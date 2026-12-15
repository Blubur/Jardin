import { supabaseAdmin } from "./supabaseAdmin";

// Un pedido «por enviar» por cada mes de suscripción:
//
// - Las que pagan por Stripe: el aviso de Stripe (app/api/webhook) crea el
//   pedido cuando llega el cobro de cada mes (evento invoice.paid).
// - Las que pagan en mano: no hay cobro que avise, así que el pedido del mes
//   se crea solo al abrir /admin/pedidos (ver crearPedidosEnMano).
//
// La columna stripe_session_id es la clave única de cada pedido: para los
// cobros mensuales guarda el id de la factura de Stripe (in_...) y para los
// de en mano "en-mano-<suscriptora>-<AAAA-MM>". Así nunca se duplica un mes.

const ZONA = "Europe/Madrid";

// "2026-12"
export function claveMes(fecha: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(fecha);
  const y = partes.find((p) => p.type === "year")?.value;
  const m = partes.find((p) => p.type === "month")?.value;
  return `${y}-${m}`;
}

// "diciembre de 2026"
export function nombreMes(fecha: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: ZONA,
    month: "long",
    year: "numeric",
  }).format(fecha);
}

// Crea (si no existe ya) el pedido de este mes de cada suscriptora en mano
// activa. Se puede llamar todas las veces que haga falta.
export async function crearPedidosEnMano(ahora = new Date()) {
  const { data: enMano, error } = await supabaseAdmin
    .from("suscriptoras")
    .select("*")
    .eq("origen", "en_mano")
    .eq("estado", "active");
  if (error) throw error;
  if (!enMano?.length) return;

  const mes = claveMes(ahora);
  // Día 1 del mes a mediodía, para que se ordenen juntos
  const [y, m] = mes.split("-").map(Number);
  const pagadoEn = new Date(Date.UTC(y, m - 1, 1, 11)).toISOString();

  const filas = enMano.map((s) => ({
    stripe_session_id: `en-mano-${s.stripe_subscription_id}-${mes}`,
    tipo: "en_mano",
    productos: `${s.plan || "Suscripción mensual"} · ${nombreMes(ahora)}`,
    importe_centimos: s.importe_centimos ?? null,
    moneda: "eur",
    email: s.email,
    nombre: s.nombre,
    telefono: s.telefono,
    direccion: s.direccion,
    stripe_subscription_id: s.stripe_subscription_id,
    pagado_en: pagadoEn,
  }));

  const { error: e2 } = await supabaseAdmin
    .from("pedidos")
    .upsert(filas, { onConflict: "stripe_session_id", ignoreDuplicates: true });
  if (e2) throw e2;
}
