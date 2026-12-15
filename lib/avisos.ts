// Aviso al móvil de Pili con cada suscripción o pedido nuevo, mediante la
// app gratuita ntfy (https://ntfy.sh): la web publica un mensaje en un
// «tema» secreto y la app del móvil, suscrita a ese tema, lo muestra como
// notificación.
//
// El nombre del tema va en la variable de entorno NTFY_TOPIC de Vercel (no
// en el código, porque el repositorio es público y cualquiera que lo sepa
// podría leer los avisos). Si la variable no está, no se avisa y todo lo
// demás funciona igual.

type Aviso = {
  titulo: string;
  mensaje: string;
  etiquetas?: string[]; // emojis de ntfy, p. ej. "tada", "envelope"
};

export async function avisarAlMovil({ titulo, mensaje, etiquetas = [] }: Aviso) {
  const tema = process.env.NTFY_TOPIC?.trim();
  if (!tema) return;

  try {
    const res = await fetch("https://ntfy.sh/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: tema,
        title: titulo,
        message: mensaje,
        tags: etiquetas,
        priority: 4, // alta: suena y vibra aunque el móvil esté en reposo
        click: "https://www.jardindelasherederas.es/admin/pedidos",
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("ntfy respondió", res.status, await res.text());
  } catch (e) {
    // Un aviso que no llega no debe impedir que se guarde el pedido.
    console.error("No se pudo mandar el aviso al móvil:", e);
  }
}
