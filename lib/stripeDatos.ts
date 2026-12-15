import type Stripe from "stripe";

// Ayudas para sacar de Stripe los datos de una clienta. Las usan el aviso de
// Stripe (app/api/webhook) y la importación de suscripciones antiguas
// (app/api/admin/suscriptoras).

export function idDe(valor: string | { id: string } | null | undefined): string | null {
  if (!valor) return null;
  return typeof valor === "string" ? valor : valor.id;
}

export function formatearDireccion(direccion: Stripe.Address | null | undefined): string | null {
  // Solo una dirección completa (con calle). Si el enlace de pago no pide
  // dirección de envío, Stripe da a lo sumo país y código postal.
  if (!direccion?.line1) return null;
  return [
    direccion.line1,
    direccion.line2,
    direccion.postal_code,
    direccion.city,
    direccion.state,
    direccion.country,
  ]
    .filter(Boolean)
    .join(", ");
}

export type DatosClienta = {
  email: string | null;
  nombre: string | null;
  telefono: string | null;
  direccion: string | null;
};

export function datosDeSesion(session: Stripe.Checkout.Session): DatosClienta {
  const envio = session.collected_information?.shipping_details;
  const facturacion = session.customer_details;
  return {
    email: facturacion?.email ?? null,
    nombre: envio?.name ?? facturacion?.name ?? null,
    telefono: facturacion?.phone ?? null,
    direccion: formatearDireccion(envio?.address) ?? formatearDireccion(facturacion?.address),
  };
}

export function datosDeCliente(cliente: Stripe.Customer): DatosClienta {
  return {
    email: cliente.email ?? null,
    nombre: cliente.shipping?.name ?? cliente.name ?? null,
    telefono: cliente.shipping?.phone ?? cliente.phone ?? null,
    direccion:
      formatearDireccion(cliente.shipping?.address) ?? formatearDireccion(cliente.address),
  };
}
