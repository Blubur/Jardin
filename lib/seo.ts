// Datos para Google y para las vistas previas al compartir la web
// (WhatsApp, Instagram, etc.). Si cambias aquí el nombre o la descripción,
// cambia en todas las páginas a la vez.

// Dirección oficial de la web. Google usa esta y no la de Vercel.
export const SITIO = "https://www.jardindelasherederas.es";

export const NOMBRE = "El Jardín de las Herederas";

// Lo que sale en la pestaña del navegador y en Google como título de la portada.
export const TITULO_PORTADA =
  "El Jardín de las Herederas · Novela de fantasía por correo, una carta al mes";

// El texto gris debajo del título en Google (mejor por debajo de 155 caracteres).
export const DESCRIPCION =
  "Suscripción de cartas en papel: cada mes recibes en tu buzón un capítulo de la novela de fantasía El Fuego de las Herederas y papelería ilustrada a mano.";

export const REDES = [
  "https://www.instagram.com/lilimuunart",
  "https://www.tiktok.com/@lilimuun",
];

// Convierte "18,50 €" en "18.50" para los datos estructurados.
export function precioNumero(texto: string): string | null {
  const m = texto.replace(/\s/g, "").match(/(\d+)(?:[.,](\d{1,2}))?/);
  if (!m) return null;
  return `${m[1]}.${(m[2] ?? "00").padEnd(2, "0")}`;
}

// Imagen que aparece al compartir un enlace de la web (1200 × 630).
export const IMAGEN = {
  url: "/vista-previa.png",
  width: 1200,
  height: 630,
  alt: "Un sobre de El Jardín de las Herederas abierto: la carta del mes, el capítulo y la papelería de la Corte",
};

// Título, descripción, dirección oficial y vista previa de una página.
// ruta: la dirección de la página, por ejemplo "/faq".
export function metaPagina(titulo: string, descripcion: string, ruta: string) {
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      type: "website" as const,
      locale: "es_ES",
      siteName: NOMBRE,
      url: ruta,
      title: `${titulo} · ${NOMBRE}`,
      description: descripcion,
      images: [IMAGEN],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${titulo} · ${NOMBRE}`,
      description: descripcion,
      images: [IMAGEN.url],
    },
  };
}
