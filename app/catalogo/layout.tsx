import { metaPagina } from "@/lib/seo";

export const metadata = metaPagina(
  "Catálogo de capítulos",
  "Todos los capítulos de El Fuego de las Herederas, novela de fantasía por entregas que llega por correo en papel, cada uno con su papelería ilustrada.",
  "/catalogo"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
