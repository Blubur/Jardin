import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { comprobarAdmin } from "../../../../lib/adminAuth";
import { crearPedidosEnMano } from "../../../../lib/pedidosMensuales";
import { esRegalo, mandarCorreo } from "../../../../lib/correos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Pedidos y suscriptoras para el panel de administración.
// Las tablas no tienen políticas públicas (solo las lee el servidor), así que
// el panel las pide aquí: se comprueba que la cuenta esté en "admins" y se
// leen con la clave de servidor.

export async function GET(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

  // El pedido de este mes de las que pagan en mano se crea al abrir el panel.
  // Si falla, se ven igualmente los pedidos que ya hay.
  try {
    await crearPedidosEnMano();
  } catch (e) {
    console.error("No se pudieron crear los pedidos en mano del mes:", e);
  }

  const [pedidos, suscriptoras] = await Promise.all([
    supabaseAdmin.from("pedidos").select("*").order("pagado_en", { ascending: false }).limit(500),
    supabaseAdmin.from("suscriptoras").select("*").order("actualizado_en", { ascending: false }),
  ]);

  if (pedidos.error || suscriptoras.error) {
    console.error("Error leyendo pedidos:", pedidos.error ?? suscriptoras.error);
    return NextResponse.json({ error: "No se pudieron leer los pedidos" }, { status: 500 });
  }

  return NextResponse.json({ pedidos: pedidos.data, suscriptoras: suscriptoras.data });
}

// Marca o desmarca un pedido como enviado: { id, enviado }
// La primera vez que se marca, se escribe a la clienta para avisarla de que
// su sobre va de camino (salvo en los pagos en mano, que entregas tú).
export async function PATCH(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

  const { id, enviado } = await req.json().catch(() => ({}));
  if (!Number.isInteger(id) || typeof enviado !== "boolean") {
    return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  }

  const { data: antes } = await supabaseAdmin
    .from("pedidos")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { data, error } = await supabaseAdmin
    .from("pedidos")
    .update({ enviado })
    .eq("id", id)
    .select("id, enviado")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  // aviso_envio_en existe tras ejecutar supabase/aviso-envio.sql; sirve para
  // no escribir dos veces si se desmarca y se vuelve a marcar.
  let correo: string | null = null;
  if (enviado && antes && !antes.enviado && !antes.aviso_envio_en && antes.tipo !== "en_mano") {
    const ok = await mandarCorreo(
      esRegalo(antes.productos) ? "enviadoRegalo" : "enviado",
      antes.email,
      antes.nombre
    );
    if (ok) {
      correo = antes.email;
      await supabaseAdmin
        .from("pedidos")
        .update({ aviso_envio_en: new Date().toISOString() })
        .eq("id", id);
    }
  }

  return NextResponse.json({ ...data, correo });
}
