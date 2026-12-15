import { metaPagina } from "@/lib/seo";

export const metadata = metaPagina(
  "Contacto",
  "Escríbeme por WhatsApp o por correo si tienes dudas sobre la suscripción de cartas de El Jardín de las Herederas.",
  "/contacto"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
