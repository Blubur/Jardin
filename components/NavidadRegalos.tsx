import Link from "next/link";
import Reveal from "@/components/Reveal";
import BotonRegalo from "@/components/BotonRegalo";
import CuentaAtras from "@/components/CuentaAtras";
import {
  PRECIO_MENSUAL,
  PRECIO_CARTA_NAVIDAD,
  PRECIO_PACK_DOBLE,
  PRECIO_REGALO_3_MESES,
  FECHA_LIMITE_NAVIDAD,
  ETIQUETA_EDICION_LIMITADA,
} from "@/lib/regalos";

const euros = (n: number) =>
  `${n.toLocaleString("es-ES", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;

const BOTON =
  "w-full rounded-sm bg-corte-oro px-6 py-3 font-medium text-corte-fondo transition hover:bg-corte-oro/90 disabled:opacity-60";

export default function NavidadRegalos() {
  const mesesPorSeparado = PRECIO_MENSUAL * 3;
  const ahorro3Meses = mesesPorSeparado - PRECIO_REGALO_3_MESES;

  const fechaTexto = FECHA_LIMITE_NAVIDAD
    ? new Date(`${FECHA_LIMITE_NAVIDAD}T12:00:00`).toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
      })
    : "";

  const etiqueta = ETIQUETA_EDICION_LIMITADA && (
    <span className="inline-block rounded-sm border border-corte-oro/40 px-3 py-1 text-sm text-corte-oro">
      {ETIQUETA_EDICION_LIMITADA}
    </span>
  );

  return (
    <>
      {/* Amigo invisible */}
      <section id="amigo-invisible" className="banda-salvia">
        <div className="py-16 sm:py-20">
          <Reveal>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="kicker">Oferta de Navidad</p>
              {etiqueta}
            </div>
            {fechaTexto && (
              <p className="mt-2 text-corte-pergamino/80">
                Pedidos hasta el {fechaTexto}. <CuentaAtras fecha={FECHA_LIMITE_NAVIDAD} />
              </p>
            )}
            <h2 className="titulo-2 mt-3">¿No sabes qué regalar en el amigo invisible?</h2>
            <p className="texto-destacado mt-4">
              Regala una carta del Jardín de las Herederas: un capítulo con su papelería
              temática, en su sobre y listo para envolver.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Reveal>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">Una carta</h3>
                <p className="precio mt-2">{euros(PRECIO_CARTA_NAVIDAD)}</p>
                <p className="mt-4 flex-1 text-base text-corte-pergamino/75">
                  Un capítulo con su papelería temática, para un regalo.
                </p>
                <div className="mt-6">
                  <BotonRegalo clave="regalo-carta" className={BOTON}>
                    Regalar una carta · {euros(PRECIO_CARTA_NAVIDAD)}
                  </BotonRegalo>
                </div>
              </div>
            </Reveal>

            <Reveal retraso={100}>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">Pack de dos cartas</h3>
                <p className="precio mt-2">
                  {euros(PRECIO_PACK_DOBLE)}{" "}
                  <span className="text-base text-corte-pergamino/60 line-through">
                    {euros(PRECIO_CARTA_NAVIDAD * 2)}
                  </span>
                </p>
                <p className="mt-4 flex-1 text-base text-corte-pergamino/75">
                  Para quien tiene que regalar a dos personas: el amigo
                  invisible y otro regalo más.
                </p>
                <div className="mt-6">
                  <BotonRegalo clave="regalo-pack-2" className={BOTON}>
                    Regalar dos cartas · {euros(PRECIO_PACK_DOBLE)}
                  </BotonRegalo>
                </div>
              </div>
            </Reveal>
          </div>

          <p className="texto mt-6">
            Te lo enviamos a ti, a la dirección que pongas al pagar, para que
            lo entregues tú en mano y el secreto siga siendo secreto.{" "}
            <span className="texto-suave">
              ¿Prefieres que le llegue directamente a la persona?{" "}
              <Link href="/contacto" className="underline underline-offset-4 hover:text-corte-pergamino">
                Escríbeme antes de comprar
              </Link>
              .
            </span>
          </p>

          <Link href="/faq-amigo-invisible" className="boton boton-secundario mt-6">
            FAQ del amigo invisible
          </Link>
        </div>
      </section>

      {/* Regalo de 3 meses */}
      <section id="regalo-navidad" className="py-16 sm:py-20">
        <Reveal>
          <div className="tarjeta sm:p-10">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="kicker">Regalo de Navidad</p>
              {etiqueta}
            </div>
            <h2 className="titulo-2 mt-3">¿No sabes qué regalar estas Navidades?</h2>
            <p className="texto-destacado mt-4">
              Regala 3 meses de El Jardín de las Herederas: un sobre al mes con
              su capítulo y su papelería temática. {euros(PRECIO_REGALO_3_MESES)} en
              un único pago: te ahorras {euros(ahorro3Meses)} frente a pagarlo mes a
              mes ({euros(mesesPorSeparado)}).
            </p>
            <p className="texto mt-3">
              Sin renovación automática: al terminar los tres meses no se cobra
              nada más. En la dirección de envío, pon la de la persona que lo
              recibe.
            </p>
            {fechaTexto && (
              <p className="texto mt-3">
                <strong className="font-semibold text-corte-pergamino">¿Cuándo llega?</strong>{" "}
                Los regalos no esperan al envío de cada mes: el primer sobre sale
                en cuanto lo pides, así que si lo pides antes del {fechaTexto} llega
                antes de Navidad. Los otros dos llegan con los envíos de enero y
                febrero.
              </p>
            )}
            <p className="texto-suave mt-3">
              ¿Quieres tener algo que dar en mano el día del regalo?{" "}
              <Link href="/tarjeta-regalo" className="underline underline-offset-4 hover:text-corte-pergamino">
                Imprime la tarjeta regalo
              </Link>
              .
            </p>
            <div className="mt-8 sm:max-w-sm">
              <BotonRegalo clave="regalo-3-meses" className={BOTON}>
                Regalar 3 meses · {euros(PRECIO_REGALO_3_MESES)}
              </BotonRegalo>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
