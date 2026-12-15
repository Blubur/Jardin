import { NextResponse } from "next/server";
import { supabaseAdmin } from "./supabaseAdmin";

// Comprueba que la petición viene de una cuenta de la tabla "admins".
// Devuelve null si todo va bien, o la respuesta de error que hay que enviar.
export async function comprobarAdmin(req: Request): Promise<NextResponse | null> {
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
