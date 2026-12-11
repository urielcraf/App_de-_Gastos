"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, LoaderCircle, Sparkles, Trash2, X } from "lucide-react";
import { borrarGasto, guardarBorradores, urlTicket, type Datos } from "@/lib/datos";
import { dinero, hoyISO, sumarDias } from "@/lib/fechas";
import { normalizar, palabrasClave } from "@/lib/texto";
import { METODOS, TIPOS_LUGAR, type Borrador } from "@/lib/tipos";
import { IconoCategoria, IconoLugar } from "./Iconos";

interface Props {
  inicial: Borrador[];
  datos: Datos;
  alCerrar: () => void;
  alGuardar: (mensaje: string) => void | Promise<void>;
}

export default function Confirmar({ inicial, datos, alCerrar, alGuardar }: Props) {
  const [lista, setLista] = useState<Borrador[]>(inicial);
  const [claves, setClaves] = useState<number[]>(() => inicial.map((_, i) => i));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editando = lista.length === 1 && !!lista[0].id;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [alCerrar]);

  const total = lista.reduce((s, b) => s + (b.monto ?? 0), 0);

  function cambiar(i: number, cambios: Partial<Borrador>) {
    setLista((l) => l.map((b, k) => (k === i ? { ...b, ...cambios } : b)));
  }

  async function guardar() {
    if (lista.some((b) => !b.monto || b.monto <= 0)) {
      setError("Falta el monto de algún gasto.");
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      await guardarBorradores(lista, datos);
      await alGuardar(
        editando ? "Cambios guardados" : lista.length > 1 ? `${lista.length} gastos guardados · ${dinero(total)}` : `Guardado · ${dinero(total)}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
      setOcupado(false);
    }
  }

  async function borrar() {
    const b = lista[0];
    if (!b.id || !confirm("¿Borrar este gasto?")) return;
    setOcupado(true);
    try {
      await borrarGasto({ id: b.id, ticket_path: b.ticket_path ?? null });
      await alGuardar("Gasto borrado");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar");
      setOcupado(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editando ? "Editar gasto" : "Confirmar gasto"}
        onClick={(e) => e.stopPropagation()}
        className="subir flex max-h-[94dvh] w-full max-w-[520px] flex-col rounded-t-[28px] bg-fondo"
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-[19px] font-bold">
            {editando ? "Editar gasto" : lista.length > 1 ? `Entendí ${lista.length} gastos` : "¿Así quedó?"}
          </h2>
          <button onClick={alCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full bg-superficie text-tinta-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
          {lista.map((b, i) => (
            <Tarjeta
              key={claves[i]}
              b={b}
              datos={datos}
              alCambiar={(c) => cambiar(i, c)}
              alQuitar={
                lista.length > 1
                  ? () => {
                      setLista((l) => l.filter((_, k) => k !== i));
                      setClaves((l) => l.filter((_, k) => k !== i));
                    }
                  : undefined
              }
            />
          ))}
        </div>

        <div className="border-t border-linea bg-superficie px-4 pb-[max(env(safe-area-inset-bottom),14px)] pt-3">
          {error && <p className="mb-2 text-sm text-peligro">{error}</p>}
          <div className="flex gap-2">
            {editando && (
              <button onClick={borrar} disabled={ocupado} aria-label="Borrar gasto" className="grid size-[52px] shrink-0 place-items-center rounded-2xl border border-linea text-peligro">
                <Trash2 className="size-5" aria-hidden />
              </button>
            )}
            <button
              onClick={guardar}
              disabled={ocupado}
              className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-acento text-[16px] font-bold text-sobre-acento disabled:opacity-60"
            >
              {ocupado ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />}
              {editando ? "Guardar cambios" : lista.length > 1 ? `Guardar ${lista.length} · ${dinero(total)}` : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold transition-colors ${
        activo ? "border-acento bg-acento text-sobre-acento" : "border-linea bg-superficie text-tinta-2"
      }`}
    >
      {children}
    </button>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 text-[12.5px] font-bold uppercase tracking-wide text-tinta-3">{children}</p>;
}

function Tarjeta({
  b, datos, alCambiar, alQuitar,
}: {
  b: Borrador;
  datos: Datos;
  alCambiar: (c: Partial<Borrador>) => void;
  alQuitar?: () => void;
}) {
  const [montoTexto, setMontoTexto] = useState(b.monto ? String(b.monto) : "");
  const [lugarTexto, setLugarTexto] = useState(
    b.lugar_id ? datos.lugares.find((l) => l.id === b.lugar_id)?.nombre ?? "" : b.lugar_nuevo?.nombre ?? "",
  );
  const [verSugerencias, setVerSugerencias] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    if (b.ticket_file) {
      const u = URL.createObjectURL(b.ticket_file);
      setFoto(u);
      return () => URL.revokeObjectURL(u);
    }
    if (b.ticket_path) urlTicket(b.ticket_path).then(setFoto);
  }, [b.ticket_file, b.ticket_path]);

  const sugerencias = useMemo(() => {
    const q = normalizar(lugarTexto);
    return datos.lugares
      .filter((l) => !q || normalizar(l.nombre).includes(q))
      .slice(0, 6);
  }, [lugarTexto, datos.lugares]);

  const hoy = hoyISO();
  const ayer = sumarDias(hoy, -1);
  const catSugerida = datos.categorias.find((c) => c.id === b.categoria_sugerida);
  const catElegida = datos.categorias.find((c) => c.id === b.categoria_id);
  const aprendera = b.categoria_id !== b.categoria_sugerida && catElegida ? palabrasClave(b.concepto).slice(0, 3) : [];

  function escribirLugar(v: string) {
    setLugarTexto(v);
    setVerSugerencias(true);
    const existente = datos.lugares.find((l) => normalizar(l.nombre) === normalizar(v));
    if (existente) alCambiar({ lugar_id: existente.id, lugar_nuevo: null });
    else alCambiar({ lugar_id: null, lugar_nuevo: v.trim() ? { nombre: v.trim(), tipo: b.lugar_nuevo?.tipo ?? "otro" } : null });
  }

  return (
    <article className="rounded-3xl bg-superficie p-4 shadow-tarjeta">
      {/* monto */}
      <div className="flex items-start gap-3">
        <label className="flex flex-1 items-baseline gap-1">
          <span className="text-[28px] font-bold text-tinta-3">$</span>
          <input
            value={montoTexto}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.,]/g, "");
              setMontoTexto(v);
              const n = Number(v.replace(/,/g, ""));
              alCambiar({ monto: Number.isFinite(n) && n > 0 ? n : null });
            }}
            inputMode="decimal"
            placeholder="0"
            aria-label="Monto"
            autoFocus={!b.monto}
            className="cifra w-full bg-transparent text-[40px] font-bold leading-none outline-none placeholder:text-tinta-3"
          />
        </label>
        {alQuitar && (
          <button onClick={alQuitar} aria-label="Quitar este gasto" className="grid size-8 place-items-center rounded-full text-tinta-3">
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <input
        value={b.concepto}
        onChange={(e) => alCambiar({ concepto: e.target.value })}
        placeholder="¿Qué compraste?"
        aria-label="Concepto"
        className="mt-1 w-full border-b border-linea bg-transparent pb-2 text-[17px] font-semibold outline-none focus:border-acento"
      />

      {b.texto_original && b.origen === "voz" && (
        <p className="mt-2 text-[13px] text-tinta-3">Escuché: «{b.texto_original}»</p>
      )}

      {/* categoría */}
      <div className="mt-4">
        <Etiqueta>Categoría</Etiqueta>
        <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4">
          {[...datos.categorias]
            .sort((x, y) => (x.id === b.categoria_sugerida ? -1 : y.id === b.categoria_sugerida ? 1 : x.orden - y.orden))
            .map((c) => (
              <Chip key={c.id} activo={c.id === b.categoria_id} onClick={() => alCambiar({ categoria_id: c.id })}>
                <IconoCategoria icono={c.icono} className="size-4" />
                {c.nombre}
              </Chip>
            ))}
        </div>
        {aprendera.length > 0 && catSugerida && (
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-acento">
            <Sparkles className="size-4 shrink-0" aria-hidden />
            Aprendo que «{aprendera.join(", ")}» va en {catElegida?.nombre}.
          </p>
        )}
      </div>

      {/* lugar */}
      <div className="relative mt-4">
        <Etiqueta>¿Dónde?</Etiqueta>
        <input
          value={lugarTexto}
          onChange={(e) => escribirLugar(e.target.value)}
          onFocus={() => setVerSugerencias(true)}
          onBlur={() => setTimeout(() => setVerSugerencias(false), 150)}
          placeholder="Súper, tianguis, tienda…"
          aria-label="Lugar"
          className="w-full rounded-xl border border-linea bg-superficie-2 px-3.5 py-2.5 text-[15px] outline-none focus:border-acento"
        />
        {verSugerencias && sugerencias.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-linea bg-superficie shadow-tarjeta">
            {sugerencias.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setLugarTexto(l.nombre);
                    setVerSugerencias(false);
                    alCambiar({ lugar_id: l.id, lugar_nuevo: null });
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[15px] hover:bg-superficie-2"
                >
                  <IconoLugar tipo={l.tipo} className="size-4 text-tinta-3" />
                  {l.nombre}
                </button>
              </li>
            ))}
          </ul>
        )}
        {b.lugar_nuevo && (
          <div className="mt-2">
            <p className="mb-1.5 text-[13px] text-tinta-3">Lugar nuevo. ¿Qué tipo es?</p>
            <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4">
              {TIPOS_LUGAR.map((t) => (
                <Chip
                  key={t.id}
                  activo={b.lugar_nuevo?.tipo === t.id}
                  onClick={() => alCambiar({ lugar_nuevo: { nombre: b.lugar_nuevo!.nombre, tipo: t.id } })}
                >
                  <IconoLugar tipo={t.id} className="size-4" />
                  {t.nombre}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* fecha y pago */}
      <div className="mt-4 grid grid-cols-1 gap-4">
        <div>
          <Etiqueta>Fecha</Etiqueta>
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip activo={b.fecha === hoy} onClick={() => alCambiar({ fecha: hoy })}>Hoy</Chip>
            <Chip activo={b.fecha === ayer} onClick={() => alCambiar({ fecha: ayer })}>Ayer</Chip>
            <input
              type="date"
              value={b.fecha}
              max={hoy}
              onChange={(e) => e.target.value && alCambiar({ fecha: e.target.value })}
              aria-label="Otra fecha"
              className={`rounded-full border px-3 py-1 text-[13.5px] font-semibold outline-none ${
                b.fecha !== hoy && b.fecha !== ayer ? "border-acento text-acento" : "border-linea text-tinta-2"
              } bg-superficie`}
            />
          </div>
        </div>
        <div>
          <Etiqueta>Pagaste con</Etiqueta>
          <div className="flex flex-wrap gap-1.5">
            {METODOS.map((m) => (
              <Chip key={m.id} activo={b.metodo_pago === m.id} onClick={() => alCambiar({ metodo_pago: b.metodo_pago === m.id ? null : m.id })}>
                {m.nombre}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {foto && (
        <a href={foto} target="_blank" rel="noreferrer" className="mt-4 block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto} alt="Foto del ticket" className="max-h-48 w-full rounded-2xl object-cover object-top" />
        </a>
      )}
    </article>
  );
}
