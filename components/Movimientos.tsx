"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { borradorDeGasto } from "@/lib/interprete";
import { dinero, fechaCorta, hoyISO, mesDe } from "@/lib/fechas";
import { normalizar } from "@/lib/texto";
import type { Datos } from "@/lib/datos";
import type { Borrador, Gasto } from "@/lib/tipos";
import FilaGasto from "./FilaGasto";
import SelectorMes from "./SelectorMes";
import { IconoCategoria } from "./Iconos";

export default function Movimientos({ datos, alEditar }: { datos: Datos; alEditar: (b: Borrador[]) => void }) {
  const [mes, setMes] = useState(mesDe(hoyISO()));
  const [categoria, setCategoria] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");

  const delMes = useMemo(() => datos.gastos.filter((g) => g.fecha.startsWith(mes)), [datos.gastos, mes]);

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda);
    return delMes.filter((g) => {
      if (categoria && g.categoria_id !== categoria) return false;
      if (!q) return true;
      const lugar = datos.lugares.find((l) => l.id === g.lugar_id)?.nombre ?? "";
      return normalizar(`${g.concepto} ${lugar}`).includes(q);
    });
  }, [delMes, categoria, busqueda, datos.lugares]);

  const porDia = useMemo(() => {
    const grupos = new Map<string, Gasto[]>();
    for (const g of filtrados) grupos.set(g.fecha, [...(grupos.get(g.fecha) ?? []), g]);
    return [...grupos.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtrados]);

  const usadas = useMemo(
    () => datos.categorias.filter((c) => delMes.some((g) => g.categoria_id === c.id)),
    [datos.categorias, delMes],
  );
  const total = filtrados.reduce((s, g) => s + g.monto, 0);

  return (
    <div className="space-y-3 pt-2">
      <SelectorMes mes={mes} alCambiar={(m) => { setMes(m); setCategoria(null); }} />

      <label className="flex items-center gap-2 rounded-2xl bg-superficie px-4 shadow-tarjeta">
        <Search className="size-[18px] text-tinta-3" aria-hidden />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar: tacos, Walmart…"
          className="w-full bg-transparent py-3 text-[15px] outline-none placeholder:text-tinta-3"
        />
      </label>

      {usadas.length > 1 && (
        <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4">
          <button
            onClick={() => setCategoria(null)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${!categoria ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie text-tinta-2"}`}
          >
            Todas
          </button>
          {usadas.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategoria(categoria === c.id ? null : c.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold ${categoria === c.id ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie text-tinta-2"}`}
            >
              <IconoCategoria icono={c.icono} className="size-4" />
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-baseline justify-between px-1 pt-1">
        <p className="text-[13px] font-semibold text-tinta-3">
          {filtrados.length} {filtrados.length === 1 ? "gasto" : "gastos"}
        </p>
        <p className="cifra text-[15px] font-bold">{dinero(total)}</p>
      </div>

      {porDia.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea px-4 py-8 text-center text-sm text-tinta-3">
          {delMes.length ? "Nada coincide con el filtro." : "Sin gastos este mes."}
        </p>
      ) : (
        porDia.map(([fecha, gastos]) => (
          <section key={fecha}>
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <h3 className="text-[14px] font-bold first-letter:uppercase">{fechaCorta(fecha)}</h3>
              <span className="cifra text-[13px] font-semibold text-tinta-3">{dinero(gastos.reduce((s, g) => s + g.monto, 0))}</span>
            </div>
            <ul className="overflow-hidden rounded-2xl bg-superficie shadow-tarjeta">
              {gastos.map((g) => (
                <FilaGasto key={g.id} gasto={g} datos={datos} alTocar={() => alEditar([borradorDeGasto(g)])} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
