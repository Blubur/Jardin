// Correos automáticos a las suscriptoras, enviados con Resend
// (https://resend.com) desde el dominio jardindelasherederas.es.
//
// - Bienvenida: cuando alguien se suscribe (aviso de Stripe).
// - Bienvenida de pago único: capítulo suelto (aviso de Stripe).
// - Gracias por tu regalo: regalos (aviso de Stripe).
// - Tu sobre ya ha salido: cuando marcas un pedido como «Enviado» en
//   /admin/pedidos (solo la primera vez, y nunca en los pagos en mano).
//
// Los textos están abajo, en TEXTOS, para poder cambiarlos sin tocar nada más.
//
// Variables de entorno en Vercel:
// - RESEND_API_KEY (obligatoria): sin ella no se manda ningún correo y todo
//   lo demás funciona igual.
// - CORREO_RESPUESTAS (recomendada): tu correo de verdad. Si una suscriptora
//   pulsa «Responder», la respuesta te llega ahí.
// - CORREO_REMITENTE (opcional): quién aparece como remitente. Por defecto
//   «Lilimuun · El Jardín de las Herederas <cartas@jardindelasherederas.es>».

const REMITENTE_POR_DEFECTO =
  "Lilimuun · El Jardín de las Herederas <cartas@jardindelasherederas.es>";
const WEB = "https://www.jardindelasherederas.es";

type Carta = {
  asunto: string;
  // Párrafos del cuerpo. {nombre} se cambia por el nombre de la clienta.
  // Lo que va entre **dos asteriscos** sale en negrita.
  parrafos: string[];
};

export const TEXTOS = {
  bienvenida: {
    asunto: "Bienvenida al Jardín, Heredera",
    parrafos: [
      "Querida {nombre}:",
      "¡Soy Lilimuun y te doy la bienvenida al Jardín! Acabas de cruzar la verja, y no sabes la ilusión que me hace. Muchísimas gracias por suscribirte. Te cuento cómo funciona a partir de ahora:",
      "**Tu primer sobre.** Todas las Herederas empiezan por el principio, así que tu primer sobre traerá el capítulo 1, lacrado y con los papeles de Nochelí que lo acompañan. Cada sobre lo escribo, lo imprimo y lo preparo yo a mano, y en cuanto el tuyo salga hacia tu casa te escribiré por aquí para que estés pendiente del buzón.",
      "**Cómo funciona la suscripción.** La fecha de corte es el día 5 de cada mes. Las suscripciones que entran antes del día 5 reciben el sobre de ese mes; si te suscribes después, tu siguiente sobre llegará con el envío del mes siguiente. Cada mes recibirás un capítulo nuevo, siguiendo la historia en orden.",
      "**Total libertad.** Puedes pausar o cancelar tu suscripción cuando quieras. Solo tienes que escribirme.",
      "Cualquier duda, o si quieres corregir tu dirección, contesta a este correo y me llegará a mí. ¡Espero que disfrutes mucho de tu primer sobre!",
      "Un abrazo y un poco de tinta en los dedos,",
    ],
  },
  pagoUnico: {
    asunto: "Bienvenida al Jardín",
    parrafos: [
      "Querida {nombre}:",
      "¡Soy Lilimuun y te doy la bienvenida al Jardín! Muchísimas gracias por unirte. Te cuento qué pasa ahora:",
      "**Tu sobre.** Ya lo tengo apuntado en mi mesa y me pongo con él: lo preparo a mano, con su lacre y su cinta. Si Correos va bien, la próxima semana recibirás en casa tu primer sobre con el capítulo 1, y el día que salga te escribiré por aquí. Ábrelo con calma, con un café o una manta, que está pensado para disfrutarlo así.",
      "**Tu compra.** Has elegido el pago único, así que no tienes que hacer nada más: no habrá cargos recurrentes ni renovaciones automáticas.",
      "**¿Y después?** Si te enamoras del formato y quieres seguir recibiendo la historia, puedes suscribirte cuando quieras. Solo tienes que escribirme, o hacerlo desde la web, y te lo dejo todo preparado.",
      "Cualquier duda, o si la dirección no es correcta, contesta a este correo y me llegará a mí. ¡Espero que disfrutes mucho de tu primer sobre!",
      "Un abrazo,",
    ],
  },
  regalo: {
    asunto: "Tu regalo ha llegado al Jardín",
    parrafos: [
      "Querida {nombre}:",
      "¡Soy Lilimuun! Muchísimas gracias por regalar el Jardín. Ya tengo tu pedido apuntado en mi mesa y me pongo con él: lo preparo a mano, con su lacre y su cinta, y en cuanto salga hacia su destino te escribiré por aquí.",
      "Si tienes cualquier duda, o la dirección no es correcta, contesta a este correo y me llegará a mí.",
      "Un abrazo,",
    ],
  },
  enviado: {
    asunto: "Tu sobre ya va de camino",
    parrafos: [
      "Querida {nombre}:",
      "Hoy ha salido de mi mesa tu sobre del Jardín, lacrado y con su cinta, rumbo a tu buzón. Suele tardar unos días en llegar, así que ve echando un vistazo cuando pases por la puerta.",
      "Ábrelo con calma, que dentro hay más de lo que parece. Y si cuando llegue te apetece contarme qué te ha parecido, contesta a este correo: leo todas las cartas.",
      "Hasta el próximo sobre,",
    ],
  },
  enviadoRegalo: {
    asunto: "Tu regalo ya va de camino",
    parrafos: [
      "Querida {nombre}:",
      "Hoy ha salido de mi mesa el sobre de tu regalo, lacrado y con su cinta, rumbo a su destino. Suele tardar unos días en llegar.",
      "Gracias por regalar el Jardín. Ojalá quien lo abra lo disfrute tanto como yo preparándolo.",
      "Con cariño,",
    ],
  },
} satisfies Record<string, Carta>;

const FIRMA = "Lilimuun";
const PIE = "El Jardín de las Herederas · jardindelasherederas.es";

function escapar(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function negritas(html: string) {
  return html.replace(/\*\*(.+?)\*\*/g, '<strong style="color:#49304F;">$1</strong>');
}

// Solo el nombre de pila: «María López» → «María».
function nombreDePila(nombre: string | null | undefined) {
  const n = nombre?.trim().split(/\s+/)[0];
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : "Heredera";
}

function componer(carta: Carta, nombre: string | null | undefined) {
  const pila = nombreDePila(nombre);
  const parrafos = carta.parrafos.map((p) => p.replace(/\{nombre\}/g, pila));

  const texto = [...parrafos.map((p) => p.replace(/\*\*/g, "")), FIRMA, "", PIE].join("\n\n");

  const html = `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#f4efe6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf8;border:1px solid #e2d4b7;border-radius:6px;">
        <tr><td style="padding:28px 32px 8px;text-align:center;font-family:Georgia,'Times New Roman',serif;color:#B59A68;font-size:13px;letter-spacing:3px;text-transform:uppercase;">
          El Jardín de las Herederas
        </td></tr>
        <tr><td style="padding:0 32px;"><hr style="border:none;border-top:1px solid #e2d4b7;margin:12px 0 20px;"></td></tr>
        <tr><td style="padding:0 32px 8px;font-family:Georgia,'Times New Roman',serif;color:#3b2a40;font-size:17px;line-height:1.6;">
          ${parrafos.map((p) => `<p style="margin:0 0 16px;">${negritas(escapar(p))}</p>`).join("\n          ")}
          <p style="margin:8px 0 24px;font-style:italic;font-size:20px;color:#49304F;">${FIRMA}</p>
        </td></tr>
        <tr><td style="padding:16px 32px 24px;border-top:1px solid #e2d4b7;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:12px;color:#8a7a6a;">
          <a href="${WEB}" style="color:#8a7a6a;">jardindelasherederas.es</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { asunto: carta.asunto, texto, html };
}

// Manda una de las cartas de TEXTOS. Devuelve true si Resend la aceptó.
// Nunca lanza un error: un correo que no sale no debe impedir que se guarde
// el pedido ni que se marque como enviado.
export async function mandarCorreo(
  tipo: keyof typeof TEXTOS,
  para: string | null | undefined,
  nombre: string | null | undefined
): Promise<boolean> {
  const clave = process.env.RESEND_API_KEY?.trim();
  const destino = para?.trim();
  if (!clave || !destino || !destino.includes("@")) return false;

  const { asunto, texto, html } = componer(TEXTOS[tipo], nombre);
  const respuestas = process.env.CORREO_RESPUESTAS?.trim();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CORREO_REMITENTE?.trim() || REMITENTE_POR_DEFECTO,
        to: [destino],
        reply_to: respuestas || undefined,
        subject: asunto,
        text: texto,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("Resend respondió", res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("No se pudo mandar el correo:", e);
    return false;
  }
}

// ¿Es un regalo? Se mira el nombre del producto de Stripe.
export function esRegalo(productos: string | null | undefined) {
  return /regalo/i.test(productos ?? "");
}
