import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/seo";

// Lo que se publica en /robots.txt: qué partes de la web puede recorrer Google.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/panel", "/perfil", "/api/", "/auth/"],
    },
    sitemap: `${SITIO}/sitemap.xml`,
    host: SITIO,
  };
}
