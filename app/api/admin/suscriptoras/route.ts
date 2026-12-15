import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { comprobarAdmin } from "../../../../lib/adminAuth";
import { datosDeCliente, datosDeSesion, idDe, type DatosClienta } from "../../../../lib/stripeDatos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Suscriptoras desde el panel de administración:
//
// - POST { accion: "importar" }: trae de Stripe todas las suscripciones,
//   también las que se dieron de alta antes de que existiera el aviso de
//   Stripe (app/api/webhook). Solo rellena los huecos: no pisa lo que ya
//   está guardado ni lo que se ha corregido a mano.
// - POST { accion: "guardar", ... }: crea una suscriptora que paga en mano
//   (sin id) o corrige los datos de una que ya existe (con id).
// - DELETE { id }: borra una suscriptora en mano. Las de Stripe se cancelan
//   en Stripe, no aquí.

const SIN_COLUMNAS =
  "Falta preparar la tabla: ejecuta supabase/suscriptoras-antiguas.sql en Supabase → SQL Editor.";

function errorDeTabla(error: { code?: string; message?: string }) {
  console.error("Error en suscriptoras:", error);
  // 42703 / PGRST204: columna que no existe (no se ha ejecutado el SQL nuevo)
  const sinColumnas = error.code === "42703" || error.code === "PGRST204";
  return NextResponse.json(
    { error: sinColumnas ? SIN_COLUMNAS : "No se pudo guardar en la base de datos." },
    { status: 500 }
  );
}

const vacio = (v: unknown) => v === null || v === undefined || v === "";

async function nombresDePlan(sub: Stripe.Subscription, cache: Map<string, string>) {
  const nombres: string[] = [];
  for (const item of sub.items.data) {
    const productoId = idDe(item.price.product as string | { id: string });
    let nombre = item.price.nickname ?? null;
    if (!nombre && productoId) {
      if (!cache.has(productoId)) {
        const producto = await stripe.products.retrieve(productoId);
        cache.set(productoId, "deleted" in producto && producto.deleted ? "" : producto.name);
      }
      nombre = cache.get(productoId) || null;
    }
    if (nombre) nombres.push(item.quantity && item.quantity > 1 ? `${nombre} ×${item.quantity}` : nombre);
  }
  return nombres.length ? nombres.join(" + ") : null;
}

function importeDe(sub: Stripe.Subscription): number | null {
  let total = 0;
  for (const item of sub.items.data) {
    if (item.price.unit_amount == null) return null;
    total += item.price.unit_amount * (item.quantity ?? 1);
  }
  return total;
}

async function datosDeStripe(sub: Stripe.Subscription): Promise<DatosClienta> {
  // Primero lo que la clienta escribió al pagar (dirección de envío), y si
  // falta algo, lo que tenga su ficha de cliente en Stripe.
  let deSesion: DatosClienta = { email: null, nombre: null, telefono: null, direccion: null };
  const sesiones = await stripe.checkout.sessions.list({ subscription: sub.id, limit: 1 });
  if (sesiones.data[0]) deSesion = datosDeSesion(sesiones.data[0]);

  const cliente = sub.customer;
  const deCliente =
    typeof cliente === "object" && !("deleted" in cliente && cliente.deleted)
      ? datosDeCliente(cliente as Stripe.Customer)
      : { email: null, nombre: null, telefono: null, direccion: null };

  return {
    email: deSesion.email ?? deCliente.email,
    nombre: deSesion.nombre ?? deCliente.nombre,
    telefono: deSesion.telefono ?? deCliente.telefono,
    direccion: deSesion.direccion ?? deCliente.direccion,
  };
}

async function importar() {
  const subs = await stripe.subscriptions
    .list({ status: "all", limit: 100, expand: ["data.customer"] })
    .autoPagingToArray({ limit: 1000 });

  const { data: existentes, error } = await supabaseAdmin.from("suscriptoras").select("*");
  if (error) return errorDeTabla(error);
  const porId = new Map((existentes ?? []).map((f) => [f.stripe_subscription_id as string, f]));

  const cache = new Map<string, string>();
  let nuevas = 0;
  let actualizadas = 0;

  for (const sub of subs) {
    // Intentos de pago que nunca llegaron a ser suscripción
    if (sub.status === "incomplete_expired") continue;

    const antes = porId.get(sub.id);
    const fila: Record<string, unknown> = {
      stripe_subscription_id: sub.id,
      stripe_customer_id: idDe(sub.customer),
      estado: sub.status,
      cancelada_al_final_del_periodo: sub.cancel_at_period_end,
      origen: "stripe",
      actualizado_en: new Date().toISOString(),
    };

    const huecos = {
      ...(await datosDeStripe(sub)),
      plan: await nombresDePlan(sub, cache),
      importe_centimos: importeDe(sub),
    };
    for (const [clave, valor] of Object.entries(huecos)) {
      if (!vacio(valor) && (!antes || vacio(antes[clave]))) fila[clave] = valor;
    }

    const { error: e } = await supabaseAdmin
      .from("suscriptoras")
      .upsert(fila, { onConflict: "stripe_subscription_id" });
    if (e) return errorDeTabla(e);
    if (antes) actualizadas++;
    else nuevas++;
  }

  return NextResponse.json({ nuevas, actualizadas });
}

const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

async function guardar(datos: Record<string, unknown>) {
  const importe = datos.importe_centimos;
  if (importe !== null && importe !== undefined && !(Number.isInteger(importe) && (importe as number) >= 0)) {
    return NextResponse.json({ error: "El importe no es válido." }, { status: 400 });
  }

  const fila: Record<string, unknown> = {
    nombre: texto(datos.nombre),
    email: texto(datos.email),
    telefono: texto(datos.telefono),
    direccion: texto(datos.direccion),
    plan: texto(datos.plan),
    notas: texto(datos.notas),
    importe_centimos: importe ?? null,
    actualizado_en: new Date().toISOString(),
  };

  const id = texto(datos.id);
  if (!id) {
    if (!fila.nombre) {
      return NextResponse.json({ error: "Escribe al menos el nombre." }, { status: 400 });
    }
    const { data, error } = await supabaseAdmin
      .from("suscriptoras")
      .insert({
        ...fila,
        stripe_subscription_id: `en-mano-${randomUUID()}`,
        origen: "en_mano",
        estado: "active",
        cancelada_al_final_del_periodo: false,
      })
      .select("*")
      .single();
    if (error) return errorDeTabla(error);
    return NextResponse.json(data);
  }

  const { data: antes, error: e1 } = await supabaseAdmin
    .from("suscriptoras")
    .select("origen")
    .eq("stripe_subscription_id", id)
    .maybeSingle();
  if (e1) return errorDeTabla(e1);
  if (!antes) return NextResponse.json({ error: "No existe esa suscriptora." }, { status: 404 });

  // Las que pagan en mano se dan de baja (o se reactivan) desde aquí. El
  // estado de las de Stripe lo pone Stripe.
  if (antes.origen === "en_mano" && typeof datos.activa === "boolean") {
    fila.estado = datos.activa ? "active" : "canceled";
  }

  const { data, error } = await supabaseAdmin
    .from("suscriptoras")
    .update(fila)
    .eq("stripe_subscription_id", id)
    .select("*")
    .single();
  if (error) return errorDeTabla(error);
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

  const datos = await req.json().catch(() => ({}));
  try {
    if (datos.accion === "importar") return await importar();
    if (datos.accion === "guardar") return await guardar(datos);
  } catch (e) {
    console.error("Error con suscriptoras:", e);
    const motivo = e instanceof Error ? ` (${e.message})` : "";
    return NextResponse.json(
      {
        error:
          datos.accion === "importar"
            ? `No se pudieron traer las suscripciones de Stripe${motivo}.`
            : "Algo ha fallado. Inténtalo otra vez.",
      },
      { status: 500 }
    );
  }
  return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string" || !id.startsWith("en-mano-")) {
    return NextResponse.json(
      { error: "Solo se pueden borrar las suscriptoras que pagan en mano." },
      { status: 400 }
    );
  }
  const { error } = await supabaseAdmin
    .from("suscriptoras")
    .delete()
    .eq("stripe_subscription_id", id)
    .eq("origen", "en_mano");
  if (error) return errorDeTabla(error);
  return NextResponse.json({ ok: true });
}
