"use client";

export default function BotonImprimir() {
  return (
    <button onClick={() => window.print()} className="boton boton-primario">
      Imprimir la tarjeta
    </button>
  );
}
