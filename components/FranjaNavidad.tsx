"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CuentaAtras from "@/components/CuentaAtras";
import { FECHA_LIMITE_NAVIDAD, navidadActiva } from "@/lib/regalos";

// Franja justo debajo de la barra fija de arriba (64 px en móvil, 72 px en pantallas grandes),
// en todas las páginas, hasta la fecha límite de Navidad.
// Se calcula en el navegador para que desaparezca sola al pasar la fecha, sin volver a publicar.
export default function FranjaNavidad() {
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    setActiva(navidadActiva());
  }, []);

  if (!activa) return null;

  const fecha = new Date(`${FECHA_LIMITE_NAVIDAD}T12:00:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });

  return (
    <div className="no-imprimir mt-16 border-b sm:mt-[72px] border-corte-oro/20 bg-corte-fondo2 px-4 py-2 text-center text-sm sm:text-base">
      <span className="text-corte-pergamino/85">
        🎁 Regalos de Navidad: pide hasta el {fecha} para que lleguen a tiempo.
      </span>{" "}
      <CuentaAtras fecha={FECHA_LIMITE_NAVIDAD} />{" "}
      <Link
        href="/#amigo-invisible"
        className="whitespace-nowrap font-medium text-corte-oro underline underline-offset-4 hover:text-corte-oro/80"
      >
        Ver regalos
      </Link>
    </div>
  );
}
