"use client";

import { useMemo, useState } from "react";
import { Crosshair, ExternalLink, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { borrarLugar, guardarLugar, type Datos } from "@/lib/datos";
import { dinero, fechaCorta } from "@/lib/fechas";
import { TIPOS_LUGAR, type Lugar, type TipoLugar } from "@/lib/tipos";
import { IconoCategoria, IconoLugar } from "./Iconos";

type Edicion = Partial<Lugar> & { nombre: string; tipo: TipoLugar };

export default function Lugares({ datos, alCambiar }: { datos: Datos; alCambiar: () => Promise<void> }) {
  const [tipo, setTipo] = useState<TipoLugar | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);

  const filas = useMemo(
    () =>
      datos.lugares
        .map((l) => {
          const gs = datos.gastos.filter((g) => g.lugar_id === l.id);
          return { l, total: gs.reduce((s, g) => s + g.monto, 0), n: gs.length, ultimo: gs[0]?.fecha ?? null };
        })
        .filter((x) => !tipo || x.l.tipo === tipo)
        .sort((a, b) => b.total - a.total || a.l.nombre.localeCompare(b.l.nombre)),
    [datos, tipo],
  );
  const tiposUsados = TIPOS_LUGAR.filter((t) => datos.lugares.some((l) => l.tipo === t.id));

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-end justify-between px-1">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">Tus lugares</h1>
          <p className="text-[13.5px] text-tinta-3">Se guardan solos cuando los mencionas.</p>
        </div>
        <button
          onClick={() => setEdicion({ nombre: "", tipo: "super" })}
          className="flex items-center gap-1.5 rounded-full bg-tinta px-3.5 py-2 text-[13.5px] font-bold text-fondo"
        >
          <Plus className="size-4" aria-hidden /> Agregar
        </button>
      </div>

      {tiposUsados.length > 1 && (
        <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4">
          <button
            onClick={() => setTipo(null)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${!tipo ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie text-tinta-2"}`}
          >
            Todos
          </button>
          {tiposUsados.map((t) => (
            <button
              key={t.id}
              onClick={() => setTipo(tipo === t.id ? null : t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${tipo === t.id ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie text-tinta-2"}`}
            >
              <IconoLugar tipo={t.id} className="size-4" />
              {t.nombre}
            </button>
          ))}
        </div>
      )}

      {filas.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea px-4 py-8 text-center text-sm text-tinta-3">
          Todavía no hay lugares. Di por ejemplo «200 en el tianguis» y aparecerá aquí.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl bg-superficie shadow-tarjeta">
          {filas.map(({ l, total, n, ultimo }) => {
            const cat = datos.categorias.find((c) => c.id === l.categoria_id);
            return (
              <li key={l.id} className="border-b border-linea last:border-0">
                <button onClick={() => setEdicion({ ...l })} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-superficie-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-superficie-2 text-tinta-2">
                    <IconoLugar tipo={l.tipo} className="size-[19px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{l.nombre}</span>
                    <span className="block truncate text-[13px] text-tinta-3">
                      {TIPOS_LUGAR.find((t) => t.id === l.tipo)?.nombre}
                      {l.zona ? ` · ${l.zona}` : ""}
                      {n ? ` · ${n} ${n === 1 ? "visita" : "visitas"}` : " · sin gastos"}
                      {ultimo ? ` · ${fechaCorta(ultimo).toLowerCase()}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="cifra block text-[15px] font-bold">{dinero(total, true)}</span>
                    {cat && (
                      <span className="flex items-center justify-end gap-1 text-[12px] text-tinta-3">
                        <IconoCategoria icono={cat.icono} className="size-3" />
                        {cat.nombre.split(" ")[0]}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {edicion && (
        <EditarLugar
          inicial={edicion}
          datos={datos}
          alCerrar={() => setEdicion(null)}
          alGuardar={async () => {
            setEdicion(null);
            await alCambiar();
          }}
        />
      )}
    </div>
  );
}

function EditarLugar({
  inicial, datos, alCerrar, alGuardar,
}: {
  inicial: Edicion;
  datos: Datos;
  alCerrar: () => void;
  alGuardar: () => Promise<void>;
}) {
  const [l, setL] = useState<Edicion>(inicial);
  const [ocupado, setOcupado] = useState(false);
  const [ubicando, setUbicando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar() {
    if (!l.nombre.trim()) return setError("Ponle nombre al lugar.");
    setOcupado(true);
    setError(null);
    try {
      await guardarLugar(l);
      await alGuardar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
      setOcupado(false);
    }
  }

  async function borrar() {
    if (!l.id || !confirm(`¿Borrar «${l.nombre}»? Sus gastos se quedan, solo pierden el lugar.`)) return;
    setOcupado(true);
    try {
      await borrarLugar(l.id);
      await alGuardar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar");
      setOcupado(false);
    }
  }

  function ubicar() {
    if (!navigator.geolocation) return setError("Este dispositivo no da ubicación.");
    setUbicando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setL((x) => ({ ...x, lat: p.coords.latitude, lng: p.coords.longitude }));
        setUbicando(false);
      },
      () => {
        setError("No pude obtener tu ubicación. Revisa el permiso.");
        setUbicando(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={alCerrar}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" className="subir max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-fondo p-4 pb-[max(env(safe-area-inset-bottom),16px)]">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-[19px] font-bold">{l.id ? "Editar lugar" : "Nuevo lugar"}</h2>
          <button onClick={alCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full bg-superficie text-tinta-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="space-y-4 rounded-3xl bg-superficie p-4 shadow-tarjeta">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-tinta-3">Nombre</span>
            <input
              value={l.nombre}
              onChange={(e) => setL({ ...l, nombre: e.target.value })}
              placeholder="Tianguis del jueves"
              autoFocus={!l.id}
              className="w-full rounded-xl border border-linea bg-superficie-2 px-3.5 py-2.5 text-[16px] font-semibold outline-none focus:border-acento"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-tinta-3">Tipo</span>
            <div className="flex flex-wrap gap-1.5">
              {TIPOS_LUGAR.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setL({ ...l, tipo: t.id })}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${l.tipo === t.id ? "border-acento bg-acento text-sobre-acento" : "border-linea text-tinta-2"}`}
                >
                  <IconoLugar tipo={t.id} className="size-4" />
                  {t.nombre}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-tinta-3">Zona o sucursal (opcional)</span>
            <input
              value={l.zona ?? ""}
              onChange={(e) => setL({ ...l, zona: e.target.value })}
              placeholder="Col. Americana"
              className="w-full rounded-xl border border-linea bg-superficie-2 px-3.5 py-2.5 text-[15px] outline-none focus:border-acento"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-tinta-3">Lo que sueles comprar aquí</span>
            <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4">
              <button
                onClick={() => setL({ ...l, categoria_id: null })}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${!l.categoria_id ? "border-acento bg-acento text-sobre-acento" : "border-linea text-tinta-2"}`}
              >
                Automático
              </button>
              {datos.categorias.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setL({ ...l, categoria_id: c.id })}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${l.categoria_id === c.id ? "border-acento bg-acento text-sobre-acento" : "border-linea text-tinta-2"}`}
                >
                  <IconoCategoria icono={c.icono} className="size-4" />
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={ubicar} className="flex items-center gap-1.5 rounded-full border border-linea px-3 py-1.5 text-[13.5px] font-semibold text-tinta-2">
              {ubicando ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Crosshair className="size-4" aria-hidden />}
              {l.lat ? "Actualizar ubicación" : "Guardar dónde estoy"}
            </button>
            {l.lat != null && l.lng != null && (
              <a
                href={`https://www.google.com/maps?q=${l.lat},${l.lng}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[13.5px] font-semibold text-acento"
              >
                Ver en el mapa <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>

        {error && <p className="mt-3 px-1 text-sm text-peligro">{error}</p>}
        <div className="mt-3 flex gap-2">
          {l.id && (
            <button onClick={borrar} disabled={ocupado} aria-label="Borrar lugar" className="grid size-[52px] place-items-center rounded-2xl border border-linea text-peligro">
              <Trash2 className="size-5" aria-hidden />
            </button>
          )}
          <button onClick={guardar} disabled={ocupado} className="h-[52px] flex-1 rounded-2xl bg-acento text-[16px] font-bold text-sobre-acento disabled:opacity-60">
            {ocupado ? "Guardando…" : "Guardar lugar"}
          </button>
        </div>
      </div>
    </div>
  );
}
