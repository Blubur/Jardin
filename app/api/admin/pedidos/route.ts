import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Pedidos y suscriptoras para el panel de administración.
// Las tablas no tienen políticas públicas (solo las lee el servidor), así que
// el panel las pide aquí: se comprueba la sesión y que la cuenta esté en
// "admins", y se leen con la clave de servidor.
async function comprobarAdmin(req: Request): Promise<NextResponse | null> {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }
  const { data: authData, error } = await supabaseAdmin.auth.getUser(token);
  const user = authData?.user;
  if (error || !user) {
    return NextResponse.json({ error: "Sesión no válida" }, { status: 401 });
  }
  const { data: admin } = await supabaseAdmin
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!admin) {
    return NextResponse.json({ error: "Solo para administración" }, { status: 403 });
  }
  return null;
}

export async function GET(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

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
export async function PATCH(req: Request) {
  const rechazo = await comprobarAdmin(req);
  if (rechazo) return rechazo;

  const { id, enviado } = await req.json().catch(() => ({}));
  if (!Number.isInteger(id) || typeof enviado !== "boolean") {
    return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("pedidos")
    .update({ enviado })
    .eq("id", id)
    .select("id, enviado")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }
  return NextResponse.json(data);
}
