"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, MapPin, PieChart } from "lucide-react";
import { DIAS, DIAS_CORTOS, aFecha, diaSemana, dinero, hoyISO, mesDe, moverMes, nombreMes, sumarDias } from "@/lib/fechas";
import type { Datos } from "@/lib/datos";
import type { Gasto } from "@/lib/tipos";

const suma = (gs: Gasto[]) => gs.reduce((s, g) => s + g.monto, 0);

/** Lo más importante de un vistazo: hoy, semana, mes, últimos 7 días y 3 datos clave. */
export default function Tablero({ datos }: { datos: Datos }) {
  const hoy = hoyISO();
  const [sel, setSel] = useState<number | null>(null);

  const t = useMemo(() => {
    const gs = datos.gastos;
    const lunes = sumarDias(hoy, -diaSemana(hoy));
    const mes = mesDe(hoy);
    const delMes = gs.filter((g) => g.fecha.startsWith(mes));
    const totalMes = suma(delMes);

    const anterior = moverMes(mes, -1);
    const diaHoy = Number(hoy.slice(8, 10));
    const anteriorAlCorte = suma(gs.filter((g) => g.fecha.startsWith(anterior) && Number(g.fecha.slice(8, 10)) <= diaHoy));
    const cambio = anteriorAlCorte > 0 ? (totalMes - anteriorAlCorte) / anteriorAlCorte : null;

    const ultimos7 = Array.from({ length: 7 }, (_, i) => {
      const f = sumarDias(hoy, i - 6);
      return { f, total: suma(gs.filter((g) => g.fecha === f)) };
    });

    // categoría que más se lleva este mes
    let topCat: { nombre: string; pct: number } | null = null;
    for (const c of datos.categorias) {
      const v = suma(delMes.filter((g) => g.categoria_id === c.id));
      if (v > 0 && (!topCat || v / totalMes > topCat.pct)) topCat = { nombre: c.nombre, pct: v / totalMes };
    }

    // día de la semana más caro (promedio, 12 semanas)
    const desde = sumarDias(hoy, -83);
    const porDia = Array(7).fill(0) as number[];
    for (const g of gs) if (g.fecha >= desde && g.fecha <= hoy) porDia[diaSemana(g.fecha)] += g.monto;
    const maxDia = Math.max(...porDia);
    const diaCaro = maxDia > 0 ? { dia: DIAS[porDia.indexOf(maxDia)], promedio: maxDia / 12 } : null;

    // lugar más visitado este mes
    let topLugar: { nombre: string; visitas: number; total: number } | null = null;
    for (const l of datos.lugares) {
      const v = delMes.filter((g) => g.lugar_id === l.id);
      if (v.length && (!topLugar || v.length > topLugar.visitas || (v.length === topLugar.visitas && suma(v) > topLugar.total)))
        topLugar = { nombre: l.nombre, visitas: v.length, total: suma(v) };
    }

    return {
      hoy: suma(gs.filter((g) => g.fecha === hoy)),
      semana: suma(gs.filter((g) => g.fecha >= lunes && g.fecha <= hoy)),
      totalMes, cambio, anterior, ultimos7, topCat, diaCaro, topLugar,
    };
  }, [datos, hoy]);

  const max7 = Math.max(...t.ultimos7.map((d) => d.total), 0);
  const activo = sel ?? 6;
  const diaActivo = t.ultimos7[activo];

  return (
    <div className="space-y-3">
      {/* cifras */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { nombre: "Hoy", valor: t.hoy },
          { nombre: "Esta semana", valor: t.semana },
          { nombre: "Este mes", valor: t.totalMes },
        ].map((k) => (
          <div key={k.nombre} className="rounded-2xl bg-superficie p-3 shadow-tarjeta">
            <p className="text-[12px] font-semibold text-tinta-3">{k.nombre}</p>
            <p className="cifra mt-0.5 text-[19px] font-bold leading-tight">{dinero(k.valor, true)}</p>
          </div>
        ))}
      </div>
      {t.cambio !== null && (
        <p className="flex items-center gap-1.5 px-1 text-[13px] text-tinta-2">
          {t.cambio >= 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
          Llevas <b className="cifra text-tinta">{Math.abs(Math.round(t.cambio * 100))} % {t.cambio >= 0 ? "más" : "menos"}</b> que a estas alturas de {nombreMes(t.anterior).split(" ")[0]}.
        </p>
      )}

      {/* últimos 7 días */}
      <section className="rounded-3xl bg-superficie p-4 shadow-tarjeta">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[16px] font-bold">Últimos 7 días</h2>
          <p className="text-[13px] text-tinta-2">
            <span className="first-letter:uppercase">{activo === 6 ? "hoy" : DIAS[diaSemana(diaActivo.f)].toLowerCase()}</span>:{" "}
            <b className="cifra text-tinta">{dinero(diaActivo.total, true)}</b>
          </p>
        </div>
        <div className="flex h-24 items-end gap-[2px] border-b border-linea">
          {t.ultimos7.map((d, i) => (
            <button
              key={d.f}
              onClick={() => setSel(sel === i ? null : i)}
              onMouseEnter={() => setSel(i)}
              onMouseLeave={() => setSel(null)}
              aria-label={`${DIAS[diaSemana(d.f)]} ${aFecha(d.f).getUTCDate()}: ${dinero(d.total)}`}
              className="flex h-full flex-1 items-end justify-center px-1"
            >
              <div
                className={`w-full max-w-10 rounded-t ${i === activo ? "bg-acento" : "bg-acento-suave"}`}
                style={{ height: d.total > 0 && max7 > 0 ? `${Math.max(4, (d.total / max7) * 100)}%` : "0" }}
              />
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex gap-[2px]">
          {t.ultimos7.map((d, i) => (
            <span key={d.f} className={`flex-1 text-center text-[11.5px] font-semibold ${i === activo ? "text-tinta" : "text-tinta-3"}`}>
              {i === 6 ? "Hoy" : DIAS_CORTOS[diaSemana(d.f)]}
            </span>
          ))}
        </div>
      </section>

      {/* tres datos clave */}
      <ul className="overflow-hidden rounded-3xl bg-superficie shadow-tarjeta">
        {[
          {
            Icono: PieChart,
            titulo: "Se te va más en",
            texto: t.topCat ? `${t.topCat.nombre} · ${Math.round(t.topCat.pct * 100)} % del mes` : "Aún sin datos",
          },
          {
            Icono: CalendarDays,
            titulo: "Tu día más caro",
            texto: t.diaCaro ? `Los ${t.diaCaro.dia.toLowerCase()} · ${dinero(t.diaCaro.promedio, true)} en promedio` : "Aún sin datos",
          },
          {
            Icono: MapPin,
            titulo: "Donde más compras",
            texto: t.topLugar
              ? `${t.topLugar.nombre} · ${t.topLugar.visitas} ${t.topLugar.visitas === 1 ? "visita" : "visitas"}, ${dinero(t.topLugar.total, true)}`
              : "Aún sin datos",
          },
        ].map(({ Icono, titulo, texto }) => (
          <li key={titulo} className="flex items-center gap-3 border-b border-linea px-4 py-3 last:border-0">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-acento-fondo text-acento">
              <Icono className="size-[18px]" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[12px] font-semibold text-tinta-3">{titulo}</span>
              <span className="block truncate text-[15px] font-semibold">{texto}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
