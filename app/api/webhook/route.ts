import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "../../../lib/stripe";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { datosDeSesion, formatearDireccion, idDe } from "../../../lib/stripeDatos";
import { nombreMes } from "../../../lib/pedidosMensuales";
import { avisarAlMovil } from "../../../lib/avisos";
import { esRegalo, mandarCorreo } from "../../../lib/correos";

export const runtime = "nodejs";

// Aviso de Stripe que apunta quién ha pagado.
//
// La web vende con enlaces de pago (buy.stripe.com) y sin registro, así que
// aquí no hay cuenta de usuaria: cada pago se guarda con el correo, el nombre,
// el teléfono y la dirección que la clienta escribe en Stripe.
//
// - Tabla "pedidos": una fila por cada pago completado (alta de suscripción,
//   cada mes de suscripción que se cobra, capítulo suelto o regalo).
// - Tabla "suscriptoras": una fila por suscripción, con su estado al día
//   (activa, pago pendiente, cancelada...).
//
// El SQL para crear las dos tablas está en supabase/pedidos.sql.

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

  const clienta = datosDeSesion(session);
  const productos = await productosDe(session);

  const { data: nuevo, error } = await supabaseAdmin.from("pedidos").upsert(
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
  ).select("id");
  if (error) throw error;

  // Aviso al móvil solo la primera vez (si Stripe repite el aviso, el pedido
  // ya existe y "nuevo" viene vacío).
  if (nuevo?.length) {
    const esSuscripcion = session.mode === "subscription";
    const importe =
      session.amount_total != null
        ? new Intl.NumberFormat("es-ES", {
            style: "currency",
            currency: (session.currency ?? "eur").toUpperCase(),
          }).format(session.amount_total / 100)
        : "";
    await avisarAlMovil({
      titulo: esSuscripcion ? "¡Nueva suscriptora!" : "¡Nuevo pedido!",
      mensaje: [
        clienta.nombre ?? clienta.email ?? "Alguien",
        [productos, importe].filter(Boolean).join(" · "),
        clienta.direccion,
      ]
        .filter(Boolean)
        .join("\n"),
      etiquetas: esSuscripcion ? ["tada", "seedling"] : ["envelope_with_arrow"],
    });

    // Correo a la clienta: bienvenida (suscripción o pago único) o gracias
    // por el regalo.
    const carta = esSuscripcion ? "bienvenida" : esRegalo(productos) ? "regalo" : "pagoUnico";
    await mandarCorreo(carta, clienta.email, clienta.nombre);
  }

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

// Cobro de cada mes de una suscripción: crea el pedido «por enviar» de ese
// mes. El primer mes ya lo apunta checkout.session.completed (el alta), así
// que aquí solo entran las renovaciones.
async function guardarCobroMensual(factura: Stripe.Invoice) {
  if (factura.billing_reason !== "subscription_cycle") return;

  // Según la versión de la API de Stripe del aviso, la suscripción viene en
  // un sitio u otro.
  const antigua = (factura as unknown as { subscription?: string | { id: string } | null })
    .subscription;
  const subId =
    idDe(factura.parent?.subscription_details?.subscription ?? null) ?? idDe(antigua ?? null);
  if (!subId) return;

  // Los datos de envío guardados de la suscriptora (incluidos los corregidos
  // a mano en el panel) mandan sobre los de la factura.
  const { data: s } = await supabaseAdmin
    .from("suscriptoras")
    .select("*")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();

  const fecha = new Date(factura.created * 1000);
  const plan =
    s?.plan ||
    factura.lines?.data?.[0]?.description ||
    "Suscripción mensual";

  const { error } = await supabaseAdmin.from("pedidos").upsert(
    {
      stripe_session_id: factura.id,
      tipo: "renovacion",
      productos: `${plan} · ${nombreMes(fecha)}`,
      importe_centimos: factura.amount_paid,
      moneda: factura.currency,
      email: s?.email ?? factura.customer_email ?? null,
      nombre: s?.nombre ?? factura.customer_shipping?.name ?? factura.customer_name ?? null,
      telefono: s?.telefono ?? factura.customer_phone ?? null,
      direccion:
        s?.direccion ??
        formatearDireccion(factura.customer_shipping?.address) ??
        formatearDireccion(factura.customer_address),
      stripe_customer_id: idDe(factura.customer),
      stripe_subscription_id: subId,
      pagado_en: fecha.toISOString(),
    },
    { onConflict: "stripe_session_id", ignoreDuplicates: true }
  );
  if (error) throw error;
}

type Suscriptora = { nombre: string | null; email: string | null; plan: string | null };

async function leerSuscriptora(id: string): Promise<Suscriptora | null> {
  const { data } = await supabaseAdmin
    .from("suscriptoras")
    .select("nombre, email, plan")
    .eq("stripe_subscription_id", id)
    .maybeSingle();
  return data;
}

function fechaCorta(segundos: number | null | undefined): string | null {
  if (!segundos) return null;
  return new Date(segundos * 1000).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Madrid",
  });
}

// Aviso al móvil cuando alguien cancela (o se lo piensa mejor y reactiva).
//
// Cuando una suscriptora cancela desde el portal, Stripe no la corta en el
// acto: la deja activa hasta el final del mes pagado (customer.subscription.
// updated con la baja programada) y ese día la termina (customer.subscription.
// deleted). Se avisa en el primer momento, y el día del final solo si no se
// había avisado antes (p. ej. si se cancela desde Stripe al instante o por
// impago).
async function avisarDeBaja(
  event: Stripe.Event,
  sub: Stripe.Subscription,
  guardada: Suscriptora | null
) {
  const quien = guardada?.nombre ?? guardada?.email ?? "Una suscriptora";
  const programada = (s: Partial<Stripe.Subscription>) =>
    Boolean(s.cancel_at_period_end) || Boolean(s.cancel_at);

  if (event.type === "customer.subscription.updated") {
    const previo = (event.data.previous_attributes ?? {}) as Partial<Stripe.Subscription>;
    const cambioBaja = "cancel_at_period_end" in previo || "cancel_at" in previo;
    if (!cambioBaja) return;

    const ahora = programada(sub);
    const entonces = programada({ ...sub, ...previo });
    if (ahora && !entonces) {
      const fin = fechaCorta(sub.cancel_at ?? sub.items?.data?.[0]?.current_period_end);
      await avisarAlMovil({
        titulo: "Han cancelado una suscripción",
        mensaje: [quien, fin ? `Sigue recibiendo sobres hasta el ${fin}.` : null, guardada?.plan]
          .filter(Boolean)
          .join("\n"),
        etiquetas: ["wilted_flower"],
      });
    } else if (!ahora && entonces) {
      await avisarAlMovil({
        titulo: "¡Ha vuelto!",
        mensaje: `${quien} ha anulado la cancelación y sigue suscrita.`,
        etiquetas: ["sparkles"],
      });
    }
    return;
  }

  // customer.subscription.deleted: la suscripción ya ha terminado.
  // Si estaba programada, ya se avisó cuando la pidió.
  if (programada(sub)) return;
  await avisarAlMovil({
    titulo: "Suscripción terminada",
    mensaje: [
      quien,
      sub.cancellation_details?.reason === "payment_failed"
        ? "Se ha cancelado porque no se pudo cobrar."
        : "Se ha dado de baja.",
    ].join("\n"),
    etiquetas: ["wilted_flower"],
  });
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
        await guardarSuscripcion(event.data.object as Stripe.Subscription);
        break;

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const antes = await leerSuscriptora(sub.id);
        await guardarSuscripcion(sub);
        await avisarDeBaja(event, sub, antes);
        break;
      }

      // Los dos avisan del cobro de una factura; vale con tener activado
      // uno de ellos (si llegan los dos, el pedido no se duplica).
      case "invoice.paid":
      case "invoice.payment_succeeded":
        await guardarCobroMensual(event.data.object as Stripe.Invoice);
        break;
    }
  } catch (e) {
    // Con un 500, Stripe reintenta el aviso durante varios días.
    console.error("Error procesando el aviso de Stripe:", e);
    return NextResponse.json({ error: "Error procesando el evento" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
