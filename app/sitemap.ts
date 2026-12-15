import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/seo";

// Lo que se publica en /sitemap.xml: la lista de páginas que queremos en Google.
// Si añades una página pública nueva, ponla aquí.
export default function sitemap(): MetadataRoute.Sitemap {
  const ahora = new Date();
  const paginas: { ruta: string; prioridad: number; frecuencia: "weekly" | "monthly" | "yearly" }[] = [
    { ruta: "/", prioridad: 1, frecuencia: "weekly" },
    { ruta: "/catalogo", prioridad: 0.8, frecuencia: "monthly" },
    { ruta: "/faq", prioridad: 0.6, frecuencia: "monthly" },
    { ruta: "/faq-amigo-invisible", prioridad: 0.4, frecuencia: "yearly" },
    { ruta: "/contacto", prioridad: 0.3, frecuencia: "yearly" },
    { ruta: "/politicas", prioridad: 0.1, frecuencia: "yearly" },
  ];
  return paginas.map((p) => ({
    url: `${SITIO}${p.ruta === "/" ? "" : p.ruta}`,
    lastModified: ahora,
    changeFrequency: p.frecuencia,
    priority: p.prioridad,
  }));
}
