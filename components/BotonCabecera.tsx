"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { navidadActiva } from "@/lib/regalos";

// Botón dorado de la barra de arriba: hasta la fecha límite lleva a los regalos de Navidad,
// después vuelve a ser "Únete" y lleva a los planes.
export default function BotonCabecera({ className }: { className: string }) {
  const [navidad, setNavidad] = useState(false);

  useEffect(() => {
    setNavidad(navidadActiva());
  }, []);

  return navidad ? (
    <Link href="/#amigo-invisible" className={className}>
      Regalos
    </Link>
  ) : (
    <Link href="/#planes" className={className}>
      Únete
    </Link>
  );
}
