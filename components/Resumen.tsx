"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Banknote, CreditCard, ArrowLeftRight, CircleHelp } from "lucide-react";
import {
  DIAS, DIAS_CORTOS, aFecha, diaSemana, diasDelMes, dinero, hoyISO, mesDe, moverMes, nombreMes, sumarDias,
} from "@/lib/fechas";
import type { Datos } from "@/lib/datos";
import type { Gasto } from "@/lib/tipos";
import SelectorMes from "./SelectorMes";
import Tablero from "./Tablero";
import { IconoCategoria, IconoLugar } from "./Iconos";

function suma(gs: Gasto[]) {
  return gs.reduce((s, g) => s + g.monto, 0);
}

function Tarjeta({ titulo, nota, children }: { titulo: string; nota?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-superficie p-4 shadow-tarjeta">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-bold">{titulo}</h2>
        {nota && <span className="text-[12px] font-medium text-tinta-3">{nota}</span>}
      </div>
      {children}
    </section>
  );
}

/** Fila con barra horizontal: una sola serie, un solo tono. */
function FilaBarra({
  icono, nombre, valor, maximo, detalle, activa, alTocar,
}: {
  icono: React.ReactNode; nombre: string; valor: number; maximo: number; detalle: string; activa: boolean; alTocar: () => void;
}) {
  const ancho = maximo > 0 ? Math.max(2, (valor / maximo) * 100) : 0;
  return (
    <li>
      <button onClick={alTocar} className="w-full py-2 text-left" aria-expanded={activa}>
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-superficie-2 text-tinta-2">{icono}</span>
          <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{nombre}</span>
          <span className="cifra shrink-0 text-[14.5px] font-bold">{dinero(valor, true)}</span>
        </div>
        <div className="ml-[42px] mt-1.5 h-2 rounded-full bg-superficie-2">
          <div className="h-2 rounded-full bg-acento" style={{ width: `${ancho}%` }} />
        </div>
        {activa && <p className="ml-[42px] mt-1.5 text-[12.5px] text-tinta-2">{detalle}</p>}
      </button>
    </li>
  );
}

export default function Resumen({ datos, alQuitarEjemplo }: { datos: Datos; alQuitarEjemplo: () => void }) {
  const hoy = hoyISO();
  const [mes, setMes] = useState(mesDe(hoy));
  const [selCat, setSelCat] = useState<string | null>(null);
  const [selLugar, setSelLugar] = useState<string | null>(null);
  const [selDiaSemana, setSelDiaSemana] = useState<number | null>(null);
  const [selDia, setSelDia] = useState<number | null>(null);

  const r = useMemo(() => {
    const gastos = datos.gastos;
    const delMes = gastos.filter((g) => g.fecha.startsWith(mes));
    const total = suma(delMes);
    const esActual = mes === mesDe(hoy);
    const diasTranscurridos = esActual ? Number(hoy.slice(8, 10)) : diasDelMes(mes);

    // mismo punto del mes anterior
    const anterior = moverMes(mes, -1);
    const corte = Math.min(diasTranscurridos, diasDelMes(anterior));
    const anteriorAlCorte = suma(gastos.filter((g) => g.fecha.startsWith(anterior) && Number(g.fecha.slice(8, 10)) <= corte));
    const cambio = anteriorAlCorte > 0 ? (total - anteriorAlCorte) / anteriorAlCorte : null;

    // por categoría
    const porCat = datos.categorias
      .map((c) => {
        const gs = delMes.filter((g) => g.categoria_id === c.id);
        return { c, total: suma(gs), n: gs.length };
      })
      .filter((x) => x.n > 0)
      .sort((a, b) => b.total - a.total);
    const sinCat = delMes.filter((g) => !g.categoria_id || !datos.categorias.some((c) => c.id === g.categoria_id));

    // por lugar
    const porLugar = datos.lugares
      .map((l) => {
        const gs = delMes.filter((g) => g.lugar_id === l.id);
        return { l, total: suma(gs), n: gs.length };
      })
      .filter((x) => x.n > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    // por día de la semana: promedio por día en las últimas 12 semanas
    const desde = sumarDias(hoy, -83);
    const ventana = gastos.filter((g) => g.fecha >= desde && g.fecha <= hoy);
    const totalSemana = Array(7).fill(0) as number[];
    const cuantos = Array(7).fill(0) as number[];
    for (let k = 0; k < 84; k++) cuantos[diaSemana(sumarDias(desde, k))]++;
    for (const g of ventana) totalSemana[diaSemana(g.fecha)] += g.monto;
    const promedioSemana = totalSemana.map((t, i) => (cuantos[i] ? t / cuantos[i] : 0));

    // día a día del mes
    const nDias = diasDelMes(mes);
    const porDia = Array.from({ length: nDias }, (_, i) => {
      const d = `${mes}-${String(i + 1).padStart(2, "0")}`;
      return suma(delMes.filter((g) => g.fecha === d));
    });

    // forma de pago
    const pagos = (["efectivo", "tarjeta", "transferencia"] as const).map((m) => ({
      m, total: suma(delMes.filter((g) => g.metodo_pago === m)),
    }));
    const sinMetodo = suma(delMes.filter((g) => !g.metodo_pago));

    const masGrande = [...delMes].sort((a, b) => b.monto - a.monto)[0];
    return {
      delMes, total, diasTranscurridos, cambio, anterior, porCat, sinCat, porLugar,
      promedioSemana, ventana, porDia, pagos, sinMetodo, masGrande,
    };
  }, [datos, mes, hoy]);

  const maxCat = r.porCat[0]?.total ?? 0;
  const maxLugar = r.porLugar[0]?.total ?? 0;
  const maxSemana = Math.max(...r.promedioSemana);
  const diaTop = r.promedioSemana.indexOf(maxSemana);
  const maxDia = Math.max(...r.porDia, 0);
  const totalPagos = r.pagos.reduce((s, p) => s + p.total, 0) + r.sinMetodo;

  const hayEjemplo = datos.gastos.some((g) => g.ejemplo);

  return (
    <div className="space-y-3 pt-2">
      <h1 className="px-1 text-[24px] font-bold tracking-tight">Tu resumen</h1>
      <Tablero datos={datos} />

      <h2 className="px-1 pt-5 text-[18px] font-bold">Detalle por mes</h2>
      <SelectorMes mes={mes} alCambiar={setMes} />

      {/* cifra principal */}
      <section className="rounded-3xl bg-superficie p-5 shadow-tarjeta">
        <p className="text-[13px] font-semibold text-tinta-3 first-letter:uppercase">Gastaste en {nombreMes(mes)}</p>
        <p className="cifra mt-0.5 text-[42px] font-bold leading-none">{dinero(r.total)}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-tinta-2">
          <span><b className="cifra text-tinta">{r.delMes.length}</b> gastos</span>
          <span><b className="cifra text-tinta">{dinero(r.total / Math.max(1, r.diasTranscurridos), true)}</b> por día</span>
        </div>
        {r.cambio !== null && (
          <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-superficie-2 px-3 py-2 text-[13.5px] text-tinta-2">
            {r.cambio >= 0 ? <ArrowUpRight className="size-4 shrink-0" aria-hidden /> : <ArrowDownRight className="size-4 shrink-0" aria-hidden />}
            <span>
              <b className="cifra text-tinta">{Math.abs(Math.round(r.cambio * 100))} % {r.cambio >= 0 ? "más" : "menos"}</b> que a estas alturas de {nombreMes(r.anterior).split(" ")[0]}
            </span>
          </p>
        )}
      </section>

      {r.delMes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea px-4 py-8 text-center text-sm text-tinta-3">
          Sin gastos en este mes. Cuando registres, aquí verás en qué se va tu dinero.
        </p>
      ) : (
        <>
          <Tarjeta titulo="¿En qué gastas?" nota="toca para ver detalle">
            <ul>
              {r.porCat.map(({ c, total, n }) => (
                <FilaBarra
                  key={c.id}
                  icono={<IconoCategoria icono={c.icono} className="size-4" />}
                  nombre={c.nombre}
                  valor={total}
                  maximo={maxCat}
                  activa={selCat === c.id}
                  alTocar={() => setSelCat(selCat === c.id ? null : c.id)}
                  detalle={`${Math.round((total / r.total) * 100)} % del mes · ${n} ${n === 1 ? "gasto" : "gastos"} · ${dinero(total / n, true)} en promedio`}
                />
              ))}
              {r.sinCat.length > 0 && (
                <li className="pt-2 text-[13px] text-tinta-3">Sin categoría: {dinero(suma(r.sinCat), true)}</li>
              )}
            </ul>
          </Tarjeta>

          <Tarjeta titulo="¿Qué días gastas más?" nota="promedio, últimas 12 semanas">
            <p className="mb-3 text-[14px] text-tinta-2">
              {selDiaSemana !== null ? (
                <>Los <b className="text-tinta">{DIAS[selDiaSemana].toLowerCase()}</b> gastas <b className="cifra text-tinta">{dinero(r.promedioSemana[selDiaSemana], true)}</b> en promedio.</>
              ) : maxSemana > 0 ? (
                <>Los <b className="text-tinta">{DIAS[diaTop].toLowerCase()}</b> son tu día más caro: <b className="cifra text-tinta">{dinero(maxSemana, true)}</b> en promedio.</>
              ) : (
                "Aún no hay suficientes datos."
              )}
            </p>
            <div className="flex h-36 items-end gap-[2px] border-b border-linea" role="list">
              {r.promedioSemana.map((v, i) => {
                const alto = maxSemana > 0 ? Math.max(v > 0 ? 3 : 0, (v / maxSemana) * 100) : 0;
                const resaltada = selDiaSemana === null ? i === diaTop : i === selDiaSemana;
                return (
                  <button
                    key={i}
                    role="listitem"
                    onClick={() => setSelDiaSemana(selDiaSemana === i ? null : i)}
                    onMouseEnter={() => setSelDiaSemana(i)}
                    onMouseLeave={() => setSelDiaSemana(null)}
                    aria-label={`${DIAS[i]}: ${dinero(v, true)} en promedio`}
                    className="flex h-full flex-1 flex-col items-center justify-end px-[3px]"
                  >
                    <div
                      className={`w-full max-w-9 rounded-t ${resaltada ? "bg-acento" : "bg-acento-suave"}`}
                      style={{ height: `${alto}%` }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-[2px]">
              {DIAS_CORTOS.map((d, i) => (
                <span key={d} className={`flex-1 text-center text-[11.5px] font-semibold ${i === (selDiaSemana ?? diaTop) ? "text-tinta" : "text-tinta-3"}`}>{d}</span>
              ))}
            </div>
          </Tarjeta>

          <Tarjeta titulo="Día a día" nota={`máximo ${dinero(maxDia, true)}`}>
            <p className="mb-3 min-h-5 text-[14px] text-tinta-2">
              {selDia !== null ? (
                <><b className="text-tinta">{selDia + 1} de {nombreMes(mes).split(" ")[0]}</b>: <b className="cifra text-tinta">{dinero(r.porDia[selDia])}</b></>
              ) : (
                "Toca una barra para ver el día."
              )}
            </p>
            <div className="relative flex h-28 items-end gap-[2px] border-b border-linea">
              {r.porDia.map((v, i) => {
                const futuro = `${mes}-${String(i + 1).padStart(2, "0")}` > hoy;
                const alto = maxDia > 0 ? (v / maxDia) * 100 : 0;
                return (
                  <button
                    key={i}
                    onClick={() => setSelDia(selDia === i ? null : i)}
                    onMouseEnter={() => setSelDia(i)}
                    aria-label={`Día ${i + 1}: ${dinero(v)}`}
                    disabled={futuro}
                    className="flex h-full flex-1 items-end"
                  >
                    <div
                      className={`w-full rounded-t-[3px] ${selDia === i ? "bg-acento" : "bg-acento-suave"}`}
                      style={{ height: v > 0 ? `${Math.max(3, alto)}%` : "0" }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between text-[11.5px] font-semibold text-tinta-3">
              <span>1</span>
              <span>15</span>
              <span>{r.porDia.length}</span>
            </div>
          </Tarjeta>

          {r.porLugar.length > 0 && (
            <Tarjeta titulo="¿Dónde compras más?">
              <ul>
                {r.porLugar.map(({ l, total, n }) => (
                  <FilaBarra
                    key={l.id}
                    icono={<IconoLugar tipo={l.tipo} className="size-4" />}
                    nombre={l.nombre}
                    valor={total}
                    maximo={maxLugar}
                    activa={selLugar === l.id}
                    alTocar={() => setSelLugar(selLugar === l.id ? null : l.id)}
                    detalle={`${n} ${n === 1 ? "visita" : "visitas"} · ${dinero(total / n, true)} por visita`}
                  />
                ))}
              </ul>
            </Tarjeta>
          )}

          <Tarjeta titulo="¿Cómo pagas?">
            <ul className="space-y-2.5">
              {[
                ...r.pagos.map((p) => ({
                  clave: p.m,
                  nombre: p.m === "efectivo" ? "Efectivo" : p.m === "tarjeta" ? "Tarjeta" : "Transferencia",
                  Icono: p.m === "efectivo" ? Banknote : p.m === "tarjeta" ? CreditCard : ArrowLeftRight,
                  total: p.total,
                })),
                { clave: "sin", nombre: "Sin especificar", Icono: CircleHelp, total: r.sinMetodo },
              ]
                .filter((p) => p.total > 0)
                .map(({ clave, nombre, Icono, total }) => (
                  <li key={clave} className="flex items-center gap-2.5">
                    <Icono className="size-[18px] text-tinta-3" aria-hidden />
                    <span className="flex-1 text-[14.5px] font-semibold">{nombre}</span>
                    <span className="cifra text-[13px] text-tinta-3">{Math.round((total / totalPagos) * 100)} %</span>
                    <span className="cifra w-24 text-right text-[14.5px] font-bold">{dinero(total, true)}</span>
                  </li>
                ))}
            </ul>
          </Tarjeta>

          {r.masGrande && (
            <section className="rounded-3xl bg-acento-fondo p-4">
              <p className="text-[12.5px] font-bold uppercase tracking-wide text-acento">Tu gasto más grande</p>
              <p className="mt-1 text-[15px]">
                <b className="cifra">{dinero(r.masGrande.monto)}</b> en {r.masGrande.concepto || "un gasto"}
                {(() => {
                  const l = datos.lugares.find((x) => x.id === r.masGrande!.lugar_id);
                  return l ? ` (${l.nombre})` : "";
                })()}
                , el {aFecha(r.masGrande.fecha).getUTCDate()} de {nombreMes(mes).split(" ")[0]}.
              </p>
            </section>
          )}
        </>
      )}

      {hayEjemplo && (
        <p className="px-1 pt-2 text-center text-[13px] text-tinta-3">
          Estás viendo datos de ejemplo.{" "}
          <button onClick={alQuitarEjemplo} className="font-semibold text-tinta-2 underline">
            Quitarlos
          </button>
        </p>
      )}
    </div>
  );
}
