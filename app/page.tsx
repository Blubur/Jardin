import Link from "next/link";
import BotonPago from "@/components/BotonPago";
import Galeria from "@/components/Galeria";
import Reveal from "@/components/Reveal";
import Petalos from "@/components/Petalos";
import NavidadRegalos from "@/components/NavidadRegalos";
import { cargarContenido } from "@/lib/contenido";
import { defecto } from "@/lib/camposEditables";
import { supabase } from "@/lib/supabaseClient";
import { CAPITULOS } from "@/lib/catalogo";
import BotonRegalo from "@/components/BotonRegalo";
import {
  navidadActiva,
  ENLACES_REGALO,
  PRECIO_3_MESES,
  PRECIO_REGALO_3_MESES,
  FECHA_LIMITE_NAVIDAD,
} from "@/lib/regalos";

const euros = (n: number) =>
  `${n.toLocaleString("es-ES", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;

export const revalidate = 0;

// Textos de las secciones nuevas (cuando quieras, los pasamos al panel de admin)
const NUEVOS: Record<string, string> = {
  "edicion.kicker": "La entrega en curso",
  "edicion.titulo": "Así llega tu sobre",
  "edicion.texto":
    "Cada mes recibes en tu buzón un capítulo nuevo del Jardín de las Herederas y la papelería que lo acompaña, lejos de las prisas de las pantallas.",
  "quien.kicker": "Detrás de la Corte",
  "quien.titulo": "¿Quién escribe estas cartas?",
  "quien.texto":
    "Soy Lilimuun. Escribo El Jardín de las Herederas, la imprimo, la preparo y la envío yo sola, a lo largo del mes y con mucho mimo.\n\nQuería que la historia llegara en papel, a tu buzón, como se recibía antes una carta.",
  "faq.titulo": "Preguntas frecuentes",
  "final.titulo": "Tu sitio en la Corte te espera",
  "final.texto": "Suscríbete y recibe el próximo capítulo en tu buzón.",
};

export default async function Home() {
  const c = await cargarContenido();
  const t = (clave: string) => c[clave] || NUEVOS[clave] || defecto(clave);

  const { data: faqsData } = await supabase
    .from("faqs")
    .select("id, pregunta, respuesta")
    .order("orden", { ascending: true });
  const faqs = faqsData ?? [];

  const disponibles = CAPITULOS.filter((x) => x.disponible);
  const capActual = disponibles[disponibles.length - 1];
  const imagenHero = c["home.imagen"];
  const navidad = navidadActiva();
  const imagenSobre = c["sobre.imagen"];
  const entregas = [1, 2, 3].map((n) => t(`sobre.entrega${n}`)).filter(Boolean);

  // Plan de 3 meses: en Navidad, al precio de regalo; después, al precio normal
  // (y solo si ya está pegado su enlace de pago en lib/regalos.ts).
  const tresMeses = navidad
    ? { precio: PRECIO_REGALO_3_MESES, clave: "regalo-3-meses" as const }
    : ENLACES_REGALO["tres-meses"]
      ? { precio: PRECIO_3_MESES, clave: "tres-meses" as const }
      : null;
  const fechaNavidad = new Date(`${FECHA_LIMITE_NAVIDAD}T12:00:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });

  return (
    <main className="inicio">
      {/* 1. Portada */}
      <section className="relative isolate overflow-hidden">
        <Petalos />
        <div className="grid items-center gap-12 py-20 sm:py-28 md:grid-cols-2">
          <Reveal>
            <p className="kicker mb-4">{t("home.kicker")}</p>
            <h1 className="titulo-1">{t("home.titulo")}</h1>
            <p className="texto-destacado mt-6 whitespace-pre-line">{t("home.intro")}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              {/* Hasta la fecha límite de Navidad, el botón principal lleva a los regalos */}
              {navidad ? (
                <>
                  <Link href="#amigo-invisible" className="boton boton-primario">
                    Regalos de Navidad
                  </Link>
                  <Link href="#planes" className="boton boton-secundario">
                    Suscríbete
                  </Link>
                </>
              ) : (
                <>
                  <Link href="#planes" className="boton boton-primario">
                    Suscríbete
                  </Link>
                  <Link href="#como-funciona" className="boton boton-secundario">
                    ¿Cómo funciona?
                  </Link>
                </>
              )}
            </div>
          </Reveal>

          {imagenHero && (
            <Reveal retraso={150}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagenHero}
                alt="El Jardín de las Herederas"
                className="w-full rounded-sm object-cover"
              />
            </Reveal>
          )}
        </div>
      </section>

      {navidad && <NavidadRegalos />}

      {/* 2. Entrega en curso */}
      {capActual && capActual.imagenes.length > 0 && (
        <section id="entrega" className="banda-clara">
          <div className="grid items-center gap-12 py-20 md:grid-cols-2">
            <Reveal>
              <Galeria imagenes={capActual.imagenes} alt={`Capítulo ${capActual.numero}`} />
            </Reveal>
            <Reveal retraso={150}>
              <p className="kicker">{t("edicion.kicker")}</p>
              <h2 className="titulo-2 mt-2">{t("edicion.titulo")}</h2>
              <p className="texto mt-4 whitespace-pre-line">{t("edicion.texto")}</p>
              <Link href="/catalogo" className="boton boton-secundario mt-8">
                Ver el catálogo de capítulos
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* 3. Qué hay dentro del sobre */}
      <section id="incluye" className="py-20">
        <Reveal>
          <h2 className="titulo-2">{t("sobre.titulo")}</h2>
          <p className="texto mt-3 whitespace-pre-line">{t("sobre.intro")}</p>
        </Reveal>
        {imagenSobre && (
          <Reveal className="mt-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagenSobre}
              alt="Un sobre del Jardín de las Herederas abierto, con todas sus piezas"
              className="w-full rounded-sm object-cover"
            />
          </Reveal>
        )}
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <Reveal key={n} retraso={n * 80}>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">{t(`incluye.${n}.titulo`)}</h3>
                <p className="texto-suave mt-2 text-base">{t(`incluye.${n}.texto`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
        {entregas.length > 0 && (
          <Reveal className="mt-12">
            <h3 className="titulo-3">{t("sobre.entregas.titulo")}</h3>
            <ul className="mt-4 space-y-3">
              {entregas.map((texto, i) => (
                <li key={i} className="texto flex gap-3">
                  <span className="flor text-corte-oro" aria-hidden="true">
                    ꕤ
                  </span>
                  <span>{texto}</span>
                </li>
              ))}
            </ul>
            {t("sobre.nota") && (
              <p className="texto-destacado mt-6 whitespace-pre-line">{t("sobre.nota")}</p>
            )}
          </Reveal>
        )}
      </section>

      {/* 4. Cómo funciona */}
      <section id="como-funciona" className="banda-salvia">
        <div className="py-20">
          <Reveal>
            <h2 className="titulo-2">{t("como.titulo")}</h2>
            <p className="texto mt-3 whitespace-pre-line">{t("como.intro")}</p>
          </Reveal>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <li key={n}>
                <Reveal retraso={n * 100}>
                  <span className="font-display text-5xl text-corte-oro">{n}</span>
                  <h3 className="titulo-3 mt-2">{t(`como.paso${n}.titulo`)}</h3>
                  <p className="mt-2 whitespace-pre-line text-corte-pergamino/75">
                    {t(`como.paso${n}.texto`)}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Quién está detrás */}
      <section id="quien" className="py-20 text-center">
        <Reveal>
          <p className="kicker">{t("quien.kicker")}</p>
          <h2 className="titulo-2 mt-2">{t("quien.titulo")}</h2>
          <div className="mt-6 space-y-4">
            {t("quien.texto")
              .split("\n\n")
              .map((p, i) => (
                <p key={i} className="text-lg leading-relaxed text-corte-pergamino/80">
                  {p}
                </p>
              ))}
          </div>
        </Reveal>
      </section>

      {/* 6. Planes */}
      <section id="planes" className="banda-clara">
        <div className="py-20">
          <Reveal>
            <h2 className="titulo-2">{t("planes.titulo")}</h2>
            <p className="texto mt-3 whitespace-pre-line">{t("planes.intro")}</p>
          </Reveal>

          <div className={`mt-10 grid gap-6 sm:grid-cols-2 ${tresMeses ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
            <Reveal>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">{t("sub.nombre")}</h3>
                <p className="precio mt-2">
                  {t("sub.precio")}{" "}
                  <span className="text-base text-corte-pergamino/60">{t("sub.periodo")}</span>
                </p>
                {t("sub.nota") && (
                  <p className="texto-suave mt-1 whitespace-pre-line">{t("sub.nota")}</p>
                )}
                <p className="mt-4 flex-1 whitespace-pre-line text-base text-corte-pergamino/75">
                  {t("sub.descripcion")}
                </p>
                <div className="mt-6">
                  <BotonPago
                    tipo="suscripcion"
                    className="w-full rounded-sm bg-corte-oro px-6 py-3 font-medium text-corte-fondo transition hover:bg-corte-oro/90 disabled:opacity-60"
                  >
                    {t("sub.boton")}
                  </BotonPago>
                </div>
              </div>
            </Reveal>

            <Reveal retraso={100}>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">{t("sub2.nombre")}</h3>
                <p className="precio mt-2">
                  {t("sub2.precio")}{" "}
                  <span className="text-base text-corte-pergamino/60">{t("sub2.periodo")}</span>
                </p>
                {t("sub2.nota") && (
                  <p className="texto-suave mt-1 whitespace-pre-line">{t("sub2.nota")}</p>
                )}
                <p className="mt-4 flex-1 whitespace-pre-line text-base text-corte-pergamino/75">
                  {t("sub2.descripcion")}
                </p>
                <div className="mt-6">
                  <BotonPago
                    tipo="suscripcion-internacional"
                    className="w-full rounded-sm bg-corte-oro px-6 py-3 font-medium text-corte-fondo transition hover:bg-corte-oro/90 disabled:opacity-60"
                  >
                    {t("sub2.boton")}
                  </BotonPago>
                </div>
              </div>
            </Reveal>

            {tresMeses && (
              <Reveal retraso={150}>
                <div className="tarjeta h-full">
                  <h3 className="titulo-3">{t("tres.nombre")}</h3>
                  <p className="precio mt-2">
                    {euros(tresMeses.precio)}{" "}
                    <span className="text-base text-corte-pergamino/60">en un pago</span>
                  </p>
                  <p className="texto-suave mt-1 whitespace-pre-line">
                    {navidad
                      ? `Precio de Navidad hasta el ${fechaNavidad}; después, ${euros(PRECIO_3_MESES)}.`
                      : t("tres.nota")}
                  </p>
                  <p className="mt-4 flex-1 whitespace-pre-line text-base text-corte-pergamino/75">
                    {t("tres.descripcion")}
                  </p>
                  <div className="mt-6">
                    <BotonRegalo
                      clave={tresMeses.clave}
                      className="w-full rounded-sm bg-corte-oro px-6 py-3 font-medium text-corte-fondo transition hover:bg-corte-oro/90 disabled:opacity-60"
                    >
                      {t("tres.boton")} · {euros(tresMeses.precio)}
                    </BotonRegalo>
                  </div>
                </div>
              </Reveal>
            )}

            <Reveal retraso={200}>
              <div className="tarjeta h-full">
                <h3 className="titulo-3">{t("cap.nombre")}</h3>
                <p className="precio mt-2">{t("cap.precio")}</p>
                <p className="texto-suave mt-1 whitespace-pre-line">{t("cap.nota")}</p>
                <p className="mt-4 flex-1 whitespace-pre-line text-base text-corte-pergamino/75">
                  {t("cap.descripcion")}
                </p>
                <div className="mt-6">
                  <BotonPago
                    tipo="capitulo"
                    capitulo={1}
                    className="w-full rounded-sm border border-corte-pergamino/30 px-6 py-3 text-corte-pergamino transition hover:border-corte-pergamino/60 disabled:opacity-60"
                  >
                    {t("cap.boton")}
                  </BotonPago>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 7. Preguntas frecuentes */}
      {faqs.length > 0 && (
        <section id="faq" className="py-20">
          <Reveal>
            <h2 className="titulo-2">{t("faq.titulo")}</h2>
            <div className="mt-8 divide-y divide-corte-oro/20 border-y border-corte-oro/20">
              {faqs.map((item) => (
                <details key={item.id} className="py-5">
                  <summary className="faq-resumen titulo-3">
                    <span className="flor" aria-hidden="true">
                      ꕤ
                    </span>
                    {item.pregunta}
                  </summary>
                  <div className="mt-3 space-y-3">
                    {item.respuesta.split("\n\n").map((parrafo: string, i: number) => (
                      <p key={i} className="texto">
                        {parrafo}
                      </p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
            <p className="texto-suave mt-8">
              ¿Tienes otra duda?{" "}
              <Link href="/contacto" className="underline underline-offset-4 hover:text-corte-pergamino">
                Escríbeme desde Contacto
              </Link>
              .
            </p>
          </Reveal>
        </section>
      )}

      {/* 8. Llamada final */}
      <section className="banda-salvia">
        <Reveal className="py-24 text-center">
          <h2 className="titulo-2">{t("final.titulo")}</h2>
          <p className="texto mx-auto mt-4">{t("final.texto")}</p>
          <Link href="#planes" className="boton boton-primario mt-8">
            Ver los planes
          </Link>
        </Reveal>
      </section>
    </main>
  );
}
