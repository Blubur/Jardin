"use client";

import { Analytics } from "@vercel/analytics/next";

// Estadísticas de visitas (Vercel Web Analytics): sin cookies y anónimas.
// Las páginas privadas (/admin, /panel, /perfil) no se cuentan, para que
// las visitas de Pili al panel no inflen las cifras.
const PRIVADAS = ["/admin", "/panel", "/perfil"];

export default function Estadisticas() {
  return (
    <Analytics
      beforeSend={(evento) => {
        const ruta = new URL(evento.url).pathname;
        if (PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + "/"))) {
          return null;
        }
        return evento;
      }}
    />
  );
}
