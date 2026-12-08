import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "../../../lib/stripe";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

export const runtime = "nodejs";

// Aviso de Stripe que apunta quién ha pagado.
//
// La web vende con enlaces de pago (buy.stripe.com) y sin registro, así que
// aquí no hay cuenta de usuaria: cada pago se guarda con el correo, el nombre,
// el teléfono y la dirección que la clienta escribe en Stripe.
//
// - Tabla "pedidos": una fila por cada pago completado (suscripción,
//   capítulo suelto o regalo de Navidad).
// - Tabla "suscriptoras": una fila por suscripción, con su estado al día
//   (activa, pago pendiente, cancelada...).
//
// El SQL para crear las dos tablas está en supabase/pedidos.sql.

function idDe(valor: string | { id: string } | null | undefined): string | null {
  if (!valor) return null;
  return typeof valor === "string" ? valor : valor.id;
}

function formatearDireccion(direccion: Stripe.Address | null | undefined): string | null {
  // Solo una dirección completa (con calle). Si el enlace de pago no pide
  // dirección de envío, Stripe da a lo sumo país y código postal.
  if (!direccion?.line1) return null;
  return [
    direccion.line1,
    direccion.line2,
    direccion.postal_code,
    direccion.city,
    direccion.state,
    direccion.country,
  ]
    .filter(Boolean)
    .join(", ");
}

function datosClienta(session: Stripe.Checkout.Session) {
  const envio = session.collected_information?.shipping_details;
  const facturacion = session.customer_details;
  return {
    email: facturacion?.email ?? null,
    nombre: envio?.name ?? facturacion?.name ?? null,
    telefono: facturacion?.phone ?? null,
    direccion: formatearDireccion(envio?.address) ?? formatearDireccion(facturacion?.address),
  };
}

// Nombre de lo que se ha comprado, tal como está en Stripe (p. ej.
// "Suscripción mensual" o "Sobre de Navidad"), con la cantidad si es más de uno.
async function productosDe(session: Stripe.Checkout.Session): Promise<string | null> {
  const lineas = await stripe.checkout.sessions.listLineItems(session.id, { limit: 20 });
  const nombres = lineas.data.map((l) =>
    l.quantity && l.quantity > 1 ? `${l.description} ×${l.quantity}` : l.description
  );
  return nombres.length ? nombres.join(" + ") : null;
}

async function guardarPedido(session: Stripe.Checkout.Session) {
  // Con tarjeta o Bizum llega pagado. Con domiciliación SEPA llega como
  // "unpaid" y se guarda cuando llega async_payment_succeeded.
  if (session.payment_status === "unpaid") return;

  const clienta = datosClienta(session);
  const productos = await productosDe(session);

  const { error } = await supabaseAdmin.from("pedidos").upsert(
    {
      stripe_session_id: session.id,
      tipo: session.mode === "subscription" ? "suscripcion" : "pago",
      productos,
      importe_centimos: session.amount_total,
      moneda: session.currency,
      ...clienta,
      stripe_customer_id: idDe(session.customer),
      stripe_subscription_id: idDe(session.subscription),
      stripe_payment_link: idDe(session.payment_link),
      pagado_en: new Date(session.created * 1000).toISOString(),
    },
    { onConflict: "stripe_session_id", ignoreDuplicates: true }
  );
  if (error) throw error;

  // La suscripción se apunta también en "suscriptoras" con los datos de envío.
  const subId = idDe(session.subscription);
  if (session.mode === "subscription" && subId) {
    const sub = await stripe.subscriptions.retrieve(subId);
    await guardarSuscripcion(sub, { ...clienta, plan: productos });
  }
}

async function guardarSuscripcion(
  sub: Stripe.Subscription,
  extra: Partial<{
    email: string | null;
    nombre: string | null;
    telefono: string | null;
    direccion: string | null;
    plan: string | null;
  }> = {}
) {
  // Solo se escriben los campos que se conocen, para no borrar con un
  // evento de actualización los datos de envío guardados al pagar.
  const fila: Record<string, unknown> = {
    stripe_subscription_id: sub.id,
    stripe_customer_id: idDe(sub.customer),
    estado: sub.status,
    cancelada_al_final_del_periodo: sub.cancel_at_period_end,
    actualizado_en: new Date().toISOString(),
  };
  for (const [clave, valor] of Object.entries(extra)) {
    if (valor) fila[clave] = valor;
  }

  const { error } = await supabaseAdmin
    .from("suscriptoras")
    .upsert(fila, { onConflict: "stripe_subscription_id" });
  if (error) throw error;
}

export async function POST(req: Request) {
  const firma = req.headers.get("stripe-signature");
  if (!firma) {
    return NextResponse.json({ error: "Falta la firma" }, { status: 400 });
  }

  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto) {
    console.error("Falta la variable STRIPE_WEBHOOK_SECRET en Vercel");
    return NextResponse.json({ error: "Webhook mal configurado" }, { status: 500 });
  }

  const cuerpo = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(cuerpo, firma, secreto);
  } catch (e) {
    // Causa típica: secreto de otro endpoint o de otro modo (prueba frente a real).
    console.error("Firma de webhook no válida:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Firma no válida" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await guardarPedido(event.data.object as Stripe.Checkout.Session);
        break;

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await guardarSuscripcion(event.data.object as Stripe.Subscription);
        break;
    }
  } catch (e) {
    // Con un 500, Stripe reintenta el aviso durante varios días.
    console.error("Error procesando el aviso de Stripe:", e);
    return NextResponse.json({ error: "Error procesando el evento" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
