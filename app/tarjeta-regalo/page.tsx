import BotonImprimir from "./BotonImprimir";

export const metadata = {
  title: "Tarjeta regalo",
  description: "Imprime la tarjeta para regalar El Jardín de las Herederas en mano.",
  // Es solo para imprimir: mejor que no salga en Google.
  robots: { index: false, follow: true },
};

// Tarjeta para imprimir y dar en mano a quien recibe el regalo.
// Al imprimir se ocultan la barra de arriba, la franja de Navidad y el pie de página.
export default function TarjetaRegaloPage() {
  return (
    <main className="contenedor">
      <div className="mx-auto max-w-2xl">
        <div className="no-imprimir">
          <p className="kicker">Regalo de Navidad</p>
          <h1 className="titulo-1">Tarjeta regalo</h1>
          <p className="texto mt-4">
            Imprímela, escribe tu nombre y el de la persona que lo recibe, y dásela
            en mano. Así tiene su regalo el mismo día, aunque el sobre llegue
            después por correo.
          </p>
          <div className="mt-6">
            <BotonImprimir />
          </div>
        </div>

        <section className="tarjeta-regalo mt-10 rounded-sm border-2 border-corte-oro/60 p-8 text-center sm:p-12">
          <p className="kicker">El Jardín de las Herederas</p>
          <h2 className="titulo-2 mt-3 text-4xl sm:text-5xl" style={{ fontFamily: "var(--font-titulo), serif" }}>
            Tienes un regalo
          </h2>
          <p className="texto-destacado mt-6">
            Un viaje a la Corte feérica en papel: <em>El Fuego de las Herederas</em>,
            con su papelería temática, llegará a tu buzón como llegaban antes las
            cartas.
          </p>

          <div className="mx-auto mt-10 max-w-sm space-y-6 text-left">
            <p className="flex items-end gap-3">
              <span className="shrink-0">Para:</span>
              <span className="h-6 flex-1 border-b border-current opacity-60" />
            </p>
            <p className="flex items-end gap-3">
              <span className="shrink-0">De:</span>
              <span className="h-6 flex-1 border-b border-current opacity-60" />
            </p>
            <div className="space-y-6 pt-2">
              <span className="block h-6 border-b border-current opacity-60" />
              <span className="block h-6 border-b border-current opacity-60" />
            </div>
          </div>

          <p className="texto-suave mt-10 text-sm">www.jardindelasherederas.es</p>
        </section>
      </div>
    </main>
  );
}
