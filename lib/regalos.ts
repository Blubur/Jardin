// Ofertas de Navidad. Cambia aquí los precios, los enlaces y la fecha límite.

// Precio normal de la suscripción mensual y del capítulo suelto (para calcular lo que se ahorra)
export const PRECIO_MENSUAL = 18.5;
export const PRECIO_CAPITULO = 21.5;

// Oferta de Navidad
export const PRECIO_CARTA_NAVIDAD = 18;
export const PRECIO_PACK_DOBLE = 34; // dos cartas
export const PRECIO_REGALO_3_MESES = 48;

// Plan de 3 meses en un solo pago, todo el año (para ti o para regalar)
export const PRECIO_3_MESES = 51;

// Payment Links de Stripe (pago único). Pega aquí cada enlace cuando lo crees.
export const ENLACES_REGALO: Record<string, string> = {
  "regalo-carta": "https://buy.stripe.com/bJeaEWcry7ax2nrdtg14404",
  "regalo-pack-2": "https://buy.stripe.com/9B6cN4dvC0M99PTfBo14405",
  "regalo-3-meses": "https://buy.stripe.com/aFaaEW4Z6fH32nr2OC14406",
  // Pega aquí el Payment Link de Stripe de los 3 meses a 51 € (pago único).
  // Mientras esté vacío, después de Navidad no se muestra la tarjeta de 3 meses.
  "tres-meses": "https://buy.stripe.com/6oUeVcgHO2Uh1jn2OC14409",
};

// Último día para pedir y que llegue antes de Navidad, con formato AAAA-MM-DD (por ejemplo "2026-12-12").
// Si lo dejas vacío, no se muestra ni la fecha ni la cuenta atrás.
export const FECHA_LIMITE_NAVIDAD = "2026-12-15";

// Texto de la etiqueta de edición limitada (cámbialo o déjalo vacío para quitarla)
export const ETIQUETA_EDICION_LIMITADA = "Sobre de Navidad · edición limitada";

// true mientras no haya pasado el último día para pedir (hora de España).
// Se usa para poner los regalos delante: botón de arriba, portada y franja de aviso.
export function navidadActiva(ahora: Date = new Date()): boolean {
  if (!FECHA_LIMITE_NAVIDAD) return false;
  const fin = new Date(`${FECHA_LIMITE_NAVIDAD}T23:59:59+01:00`).getTime();
  return !isNaN(fin) && ahora.getTime() <= fin;
}
