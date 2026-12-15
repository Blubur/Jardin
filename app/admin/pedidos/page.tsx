"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Pedido = {
  id: number;
  tipo: string;
  productos: string | null;
  importe_centimos: number | null;
  moneda: string | null;
  email: string | null;
  nombre: string | null;
  telefono: string | null;
  direccion: string | null;
  pagado_en: string;
  enviado: boolean;
};

type Suscriptora = {
  stripe_subscription_id: string;
  email: string | null;
  nombre: string | null;
  telefono: string | null;
  direccion: string | null;
  plan: string | null;
  estado: string | null;
  cancelada_al_final_del_periodo: boolean | null;
  actualizado_en: string;
  // Estas tres existen tras ejecutar supabase/suscriptoras-antiguas.sql
  origen?: string | null; // 'stripe' o 'en_mano'
  importe_centimos?: number | null;
  notas?: string | null;
};

const TIPOS: Record<string, string> = {
  suscripcion: "alta de suscripción",
  renovacion: "mes de suscripción (Stripe)",
  en_mano: "mes de suscripción (en mano)",
};

const ACTIVAS = ["active", "trialing", "past_due"];
const esActiva = (s: Suscriptora) => ACTIVAS.includes(String(s.estado));

type Vista = "por-enviar" | "enviados" | "todos" | "suscriptoras";

const ESTADOS: Record<string, string> = {
  active: "Activa",
  trialing: "En prueba",
  past_due: "Pago pendiente",
  canceled: "Cancelada",
  unpaid: "Impagada",
  incomplete: "Incompleta",
  incomplete_expired: "Caducada",
  paused: "Pausada",
};

// Mismos estilos que el resto del panel de administración
const FUENTE =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const BTN_PRIMARIO =
  "inline-flex items-center justify-center rounded-md bg-[#49304F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#5b3d63] disabled:cursor-not-allowed disabled:opacity-40";
const BTN_SECUNDARIO =
  "inline-flex items-center justify-center rounded-md border border-[#d5d8df] bg-white px-4 py-2 text-sm font-medium text-[#1f2430] transition hover:bg-[#f4f5f7] disabled:cursor-not-allowed disabled:opacity-40";
const ENLACE_LATERAL =
  "block rounded-md border-l-2 border-transparent px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white";

function euros(centimos: number | null, moneda: string | null) {
  if (centimos == null) return "—";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: (moneda ?? "eur").toUpperCase(),
  }).format(centimos / 100);
}

function fecha(iso: string) {
  return new Date(iso).toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PedidosPage() {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [esAdmin, setEsAdmin] = useState(false);
  const [error, setError] = useState("");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [suscriptoras, setSuscriptoras] = useState<Suscriptora[]>([]);
  const [vista, setVista] = useState<Vista>("por-enviar");
  const [buscar, setBuscar] = useState("");
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const [importando, setImportando] = useState(false);
  // null: sin formulario abierto; "nueva": alta en mano; si no, el id que se edita
  const [editando, setEditando] = useState<string | null>(null);

  const token = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const cargar = useCallback(async () => {
    setError("");
    const t = await token();
    if (!t) {
      router.push("/registro");
      return;
    }
    const res = await fetch("/api/admin/pedidos", {
      headers: { Authorization: `Bearer ${t}` },
      cache: "no-store",
    });
    if (res.status === 401) {
      router.push("/registro");
      return;
    }
    if (res.status === 403) {
      setEsAdmin(false);
      setCargando(false);
      return;
    }
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "No se pudieron cargar los pedidos.");
    } else {
      setPedidos(json.pedidos ?? []);
      setSuscriptoras(json.suscriptoras ?? []);
    }
    setEsAdmin(true);
    setCargando(false);
  }, [router, token]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function marcarEnviado(p: Pedido, enviado: boolean) {
    setOcupado(p.id);
    setError("");
    const t = await token();
    const res = await fetch("/api/admin/pedidos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ id: p.id, enviado }),
    });
    if (res.ok) {
      setPedidos((lista) => lista.map((x) => (x.id === p.id ? { ...x, enviado } : x)));
      const r = await res.json().catch(() => ({}));
      setAviso(r.correo ? `Le he escrito a ${r.correo} para avisarla de que su sobre va de camino.` : "");
    } else {
      setError("No se pudo guardar el cambio. Inténtalo otra vez.");
    }
    setOcupado(null);
  }

  async function traerDeStripe() {
    setImportando(true);
    setError("");
    setAviso("");
    const t = await token();
    const res = await fetch("/api/admin/suscriptoras", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ accion: "importar" }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setAviso(
        `Listo: ${json.nuevas} ${json.nuevas === 1 ? "suscripción nueva" : "suscripciones nuevas"} y ${
          json.actualizadas
        } ya ${json.actualizadas === 1 ? "conocida" : "conocidas"} al día.`
      );
      await cargar();
    } else {
      setError(json.error ?? "No se pudieron traer las suscripciones de Stripe.");
    }
    setImportando(false);
  }

  async function guardarSuscriptora(datos: Record<string, unknown>) {
    setError("");
    setAviso("");
    const t = await token();
    const res = await fetch("/api/admin/suscriptoras", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ accion: "guardar", ...datos }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "No se pudo guardar. Inténtalo otra vez.");
      return;
    }
    setSuscriptoras((lista) =>
      lista.some((x) => x.stripe_subscription_id === json.stripe_subscription_id)
        ? lista.map((x) => (x.stripe_subscription_id === json.stripe_subscription_id ? json : x))
        : [json, ...lista]
    );
    setEditando(null);
  }

  async function borrarSuscriptora(s: Suscriptora) {
    if (!window.confirm(`¿Borrar a ${s.nombre ?? "esta suscriptora"} de la lista?`)) return;
    setError("");
    const t = await token();
    const res = await fetch("/api/admin/suscriptoras", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ id: s.stripe_subscription_id }),
    });
    if (res.ok) {
      setSuscriptoras((lista) =>
        lista.filter((x) => x.stripe_subscription_id !== s.stripe_subscription_id)
      );
      setEditando(null);
    } else {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "No se pudo borrar.");
    }
  }

  const texto = buscar.trim().toLowerCase();
  const coincide = (campos: (string | null)[]) =>
    !texto || campos.some((c) => c?.toLowerCase().includes(texto));

  const pedidosVisibles = useMemo(
    () =>
      pedidos
        .filter((p) =>
          vista === "por-enviar" ? !p.enviado : vista === "enviados" ? p.enviado : true
        )
        .filter((p) => coincide([p.nombre, p.email, p.direccion, p.productos, p.telefono])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pedidos, vista, texto]
  );

  // Primero las activas y, dentro de cada grupo, por nombre
  const suscriptorasVisibles = suscriptoras
    .filter((s) => coincide([s.nombre, s.email, s.direccion, s.plan, s.notas ?? null]))
    .sort(
      (a, b) =>
        Number(esActiva(b)) - Number(esActiva(a)) ||
        (a.nombre ?? "").localeCompare(b.nombre ?? "", "es")
    );

  const porEnviar = pedidos.filter((p) => !p.enviado).length;
  const activas = suscriptoras.filter(esActiva).length;
  const alMes = suscriptoras
    .filter(esActiva)
    .reduce((total, s) => total + (s.importe_centimos ?? 0), 0);

  const capa = "fixed inset-0 z-[100] flex bg-[#f4f5f7] text-[#1f2430]";

  if (cargando) {
    return (
      <div className={`${capa} items-center justify-center`} style={{ fontFamily: FUENTE }}>
        <p className="text-sm text-[#6b7280]">Cargando pedidos...</p>
      </div>
    );
  }

  if (!esAdmin) {
    return (
      <div className={`${capa} items-center justify-center px-6`} style={{ fontFamily: FUENTE }}>
        <div className="w-full max-w-sm rounded-lg border border-[#e3e5ea] bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold [font-family:inherit]">Acceso restringido</h1>
          <p className="mt-2 text-sm text-[#6b7280]">Esta página es solo para administración.</p>
          <Link href="/" className={`${BTN_PRIMARIO} mt-6`}>
            Volver a la web
          </Link>
        </div>
      </div>
    );
  }

  const pestanas: { id: Vista; etiqueta: string; n?: number }[] = [
    { id: "por-enviar", etiqueta: "Por enviar", n: porEnviar },
    { id: "enviados", etiqueta: "Enviados" },
    { id: "todos", etiqueta: "Todos los pedidos", n: pedidos.length },
    { id: "suscriptoras", etiqueta: "Suscriptoras", n: activas },
  ];

  return (
    <div className={capa} style={{ fontFamily: FUENTE }}>
      {/* Barra lateral */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#30213A] text-white md:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-sm font-semibold leading-tight">El Jardín de las Herederas</p>
          <p className="mt-0.5 text-xs text-white/55">Panel de administración</p>
        </div>
        <nav aria-label="Secciones" className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-xs font-medium text-white/45">Contenido de la web</p>
          <Link href="/admin" className={ENLACE_LATERAL}>
            Textos e imágenes
          </Link>
          <p className="mt-6 px-3 pb-2 text-xs font-medium text-white/45">Gestión</p>
          <span
            aria-current="page"
            className="flex w-full items-center justify-between rounded-md border-l-2 border-[#B59A68] bg-white/10 px-3 py-2 text-sm text-white"
          >
            <span>Pedidos</span>
            {porEnviar > 0 && (
              <span className="ml-2 rounded-full bg-[#B59A68] px-1.5 text-xs font-medium text-[#30213A]">
                {porEnviar}
              </span>
            )}
          </span>
          <Link href="/admin/catalogo" className={ENLACE_LATERAL}>
            Catálogo de capítulos
          </Link>
        </nav>
      </aside>

      {/* Zona principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#e3e5ea] bg-white px-6 py-3 md:h-16 md:flex-nowrap md:px-8 md:py-0">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold [font-family:inherit]">Pedidos</h1>
            <p className="text-xs text-[#6b7280]">
              {porEnviar} por enviar · {activas}{" "}
              {activas === 1 ? "suscripción activa" : "suscripciones activas"}
              {alMes > 0 ? ` · ${euros(alMes, "eur")} al mes` : ""}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/admin" className={`${BTN_SECUNDARIO} md:hidden`}>
              Panel
            </Link>
            <button onClick={cargar} className={BTN_SECUNDARIO}>
              Actualizar
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {pestanas.map((p) => (
              <button
                key={p.id}
                onClick={() => setVista(p.id)}
                aria-pressed={vista === p.id}
                className={`rounded-full px-3 py-1.5 text-sm transition ${
                  vista === p.id
                    ? "bg-[#49304F] text-white"
                    : "border border-[#d5d8df] bg-white text-[#1f2430] hover:bg-[#f4f5f7]"
                }`}
              >
                {p.etiqueta}
                {p.n !== undefined && <span className="ml-1.5 opacity-70">{p.n}</span>}
              </button>
            ))}
            <input
              type="search"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar por nombre, correo o dirección"
              className="ml-auto w-full rounded-md border border-[#d5d8df] bg-white px-3 py-2 text-sm sm:w-72"
            />
          </div>

          {error && (
            <p className="mb-4 rounded-md border border-[#f1c9c5] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
              {error}
            </p>
          )}

          {aviso && (
            <p className="mb-4 rounded-md border border-[#c6e7d0] bg-[#f0faf3] px-4 py-3 text-sm text-[#1e6b3a]">
              {aviso}
            </p>
          )}

          {vista === "suscriptoras" ? (
            <>
              <div className="mb-4 rounded-lg border border-[#e3e5ea] bg-white p-4 text-sm text-[#4b5260] shadow-sm">
                <p>
                  Aquí está la lista de envío de cada mes. Las suscripciones que se hicieron
                  antes de que la web apuntara los pagos se traen con «Traer suscripciones de
                  Stripe» (se puede pulsar las veces que haga falta: no borra nada). Las que
                  pagan en mano se añaden con «Añadir suscriptora en mano».
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={traerDeStripe} disabled={importando} className={BTN_PRIMARIO}>
                    {importando ? "Trayendo de Stripe..." : "Traer suscripciones de Stripe"}
                  </button>
                  <button
                    onClick={() => setEditando("nueva")}
                    disabled={editando === "nueva"}
                    className={BTN_SECUNDARIO}
                  >
                    Añadir suscriptora en mano
                  </button>
                </div>
              </div>

              {editando === "nueva" && (
                <div className="mb-3 rounded-lg border border-[#B59A68]/50 bg-white p-4 shadow-sm">
                  <p className="mb-3 font-medium">Nueva suscriptora en mano</p>
                  <FormSuscriptora
                    enMano
                    onGuardar={guardarSuscriptora}
                    onCancelar={() => setEditando(null)}
                  />
                </div>
              )}

              {suscriptorasVisibles.length === 0 ? (
                <Vacio texto="Todavía no hay suscripciones." />
              ) : (
                <ul className="space-y-3">
                  {suscriptorasVisibles.map((s) => {
                    const enMano = s.origen === "en_mano";
                    return (
                      <li
                        key={s.stripe_subscription_id}
                        className={`rounded-lg border border-[#e3e5ea] bg-white p-4 shadow-sm ${
                          esActiva(s) ? "" : "opacity-60"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-medium">{s.nombre ?? "Sin nombre"}</p>
                            <p className="text-sm text-[#6b7280]">{s.email ?? "Sin correo"}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {s.importe_centimos != null && (
                              <span className="rounded-full bg-[#f4f5f7] px-2.5 py-1 text-xs font-medium">
                                {euros(s.importe_centimos, "eur")}/mes
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                enMano ? "bg-[#f6efe2] text-[#6b5a35]" : "bg-[#f4f5f7]"
                              }`}
                            >
                              {enMano ? "En mano" : "Stripe"}
                            </span>
                            <span className="rounded-full bg-[#f4f5f7] px-2.5 py-1 text-xs font-medium">
                              {enMano && esActiva(s)
                                ? "Activa"
                                : enMano
                                  ? "De baja"
                                  : ESTADOS[String(s.estado)] ?? s.estado ?? "—"}
                              {s.cancelada_al_final_del_periodo
                                ? " · se cancela al final del mes"
                                : ""}
                            </span>
                            {editando !== s.stripe_subscription_id && (
                              <button
                                onClick={() => setEditando(s.stripe_subscription_id)}
                                className="rounded-md border border-[#d5d8df] px-2.5 py-1 text-xs hover:bg-[#f4f5f7]"
                              >
                                Editar
                              </button>
                            )}
                          </div>
                        </div>
                        {editando === s.stripe_subscription_id ? (
                          <div className="mt-3">
                            <FormSuscriptora
                              inicial={s}
                              enMano={enMano}
                              onGuardar={(d) =>
                                guardarSuscriptora({ ...d, id: s.stripe_subscription_id })
                              }
                              onCancelar={() => setEditando(null)}
                              onBorrar={enMano ? () => borrarSuscriptora(s) : undefined}
                            />
                          </div>
                        ) : (
                          <Datos
                            filas={[
                              ["Plan", s.plan],
                              ["Dirección", s.direccion],
                              ["Teléfono", s.telefono],
                              ...(s.notas ? ([["Notas", s.notas]] as [string, string][]) : []),
                            ]}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : pedidosVisibles.length === 0 ? (
            <Vacio
              texto={vista === "por-enviar" ? "No hay nada pendiente de enviar." : "No hay pedidos."}
            />
          ) : (
            <ul className="space-y-3">
              {pedidosVisibles.map((p) => (
                <li
                  key={p.id}
                  className={`rounded-lg border bg-white p-4 shadow-sm ${
                    p.enviado ? "border-[#e3e5ea] opacity-70" : "border-[#B59A68]/50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{p.productos ?? "Pedido"}</p>
                      <p className="text-sm text-[#6b7280]">
                        {fecha(p.pagado_en)} · {euros(p.importe_centimos, p.moneda)}
                        {TIPOS[p.tipo] ? ` · ${TIPOS[p.tipo]}` : ""}
                      </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#d5d8df] px-3 py-1.5 text-sm">
                      <input
                        type="checkbox"
                        checked={p.enviado}
                        disabled={ocupado === p.id}
                        onChange={(e) => marcarEnviado(p, e.target.checked)}
                        className="h-4 w-4 accent-[#49304F]"
                      />
                      Enviado
                    </label>
                  </div>
                  <Datos
                    filas={[
                      ["Nombre", p.nombre],
                      ["Correo", p.email],
                      ["Teléfono", p.telefono],
                      ["Dirección", p.direccion],
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}

function Datos({ filas }: { filas: [string, string | null][] }) {
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto,1fr]">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="contents">
          <dt className="text-[#6b7280]">{etiqueta}</dt>
          <dd className="break-words">{valor || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Vacio({ texto }: { texto: string }) {
  return (
    <p className="rounded-lg border border-dashed border-[#d5d8df] bg-white px-4 py-10 text-center text-sm text-[#6b7280]">
      {texto}
    </p>
  );
}

function FormSuscriptora({
  inicial,
  enMano,
  onGuardar,
  onCancelar,
  onBorrar,
}: {
  inicial?: Suscriptora;
  enMano: boolean;
  onGuardar: (datos: Record<string, unknown>) => Promise<void>;
  onCancelar: () => void;
  onBorrar?: () => void;
}) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [email, setEmail] = useState(inicial?.email ?? "");
  const [telefono, setTelefono] = useState(inicial?.telefono ?? "");
  const [direccion, setDireccion] = useState(inicial?.direccion ?? "");
  const [plan, setPlan] = useState(inicial?.plan ?? (enMano ? "Suscripción mensual (en mano)" : ""));
  const [importe, setImporte] = useState(
    inicial?.importe_centimos != null ? String(inicial.importe_centimos / 100).replace(".", ",") : ""
  );
  const [notas, setNotas] = useState(inicial?.notas ?? "");
  const [activa, setActiva] = useState(inicial ? esActiva(inicial) : true);
  const [guardando, setGuardando] = useState(false);

  const importeNum = importe.trim() ? Number(importe.trim().replace(",", ".")) : null;
  const importeMal = importeNum !== null && (!Number.isFinite(importeNum) || importeNum < 0);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (importeMal) return;
    setGuardando(true);
    await onGuardar({
      nombre,
      email,
      telefono,
      direccion,
      plan,
      notas,
      importe_centimos: importeNum === null ? null : Math.round(importeNum * 100),
      ...(enMano && inicial ? { activa } : {}),
    });
    setGuardando(false);
  }

  const campo = "w-full rounded-md border border-[#d5d8df] bg-white px-3 py-2 text-sm";
  const etiqueta = "block text-xs font-medium text-[#6b7280]";

  return (
    <form onSubmit={enviar} className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1">
        <span className={etiqueta}>Nombre</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} required={enMano} />
      </label>
      <label className="space-y-1">
        <span className={etiqueta}>Correo</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
      </label>
      <label className="space-y-1 sm:col-span-2">
        <span className={etiqueta}>Dirección de envío</span>
        <input value={direccion} onChange={(e) => setDireccion(e.target.value)} className={campo} />
      </label>
      <label className="space-y-1">
        <span className={etiqueta}>Teléfono</span>
        <input value={telefono} onChange={(e) => setTelefono(e.target.value)} className={campo} />
      </label>
      <label className="space-y-1">
        <span className={etiqueta}>Paga al mes (€)</span>
        <input
          inputMode="decimal"
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          placeholder="11"
          className={`${campo} ${importeMal ? "border-[#b42318]" : ""}`}
        />
      </label>
      <label className="space-y-1 sm:col-span-2">
        <span className={etiqueta}>Plan</span>
        <input value={plan} onChange={(e) => setPlan(e.target.value)} className={campo} />
      </label>
      <label className="space-y-1 sm:col-span-2">
        <span className={etiqueta}>Notas (solo las ves tú)</span>
        <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} className={campo} />
      </label>
      {enMano && inicial && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={activa}
            onChange={(e) => setActiva(e.target.checked)}
            className="h-4 w-4 accent-[#49304F]"
          />
          Sigue suscrita (desmárcalo si se da de baja)
        </label>
      )}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" disabled={guardando || importeMal} className={BTN_PRIMARIO}>
          {guardando ? "Guardando..." : "Guardar"}
        </button>
        <button type="button" onClick={onCancelar} className={BTN_SECUNDARIO}>
          Cancelar
        </button>
        {onBorrar && (
          <button
            type="button"
            onClick={onBorrar}
            className="ml-auto text-sm text-[#b42318] hover:underline"
          >
            Borrar de la lista
          </button>
        )}
      </div>
    </form>
  );
}
