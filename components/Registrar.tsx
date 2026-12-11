"use client";

import { useMemo, useRef, useState } from "react";
import { LoaderCircle, Mic, PenLine, Send, Square } from "lucide-react";
import { Icono3D } from "./Iconos";
import { useVoz } from "@/lib/useVoz";
import { interpretar, borradorVacio, borradorDeGasto } from "@/lib/interprete";
import { leerTicket } from "@/lib/ocr";
import { dinero, hoyISO } from "@/lib/fechas";
import type { Datos } from "@/lib/datos";
import type { Borrador } from "@/lib/tipos";
import FilaGasto from "./FilaGasto";

const EJEMPLOS = [
  "250 en el Walmart de despensa con tarjeta",
  "85 de tacos ayer",
  "150 en el tianguis de verduras y 40 de tortillas",
  "gasolina 600 en Pemex",
];

interface Props {
  datos: Datos;
  cargando: boolean;
  alInterpretar: (b: Borrador[]) => void;
  alEditar: (b: Borrador[]) => void;
  alCargarEjemplo: () => Promise<void>;
}

export default function Registrar({ datos, cargando, alInterpretar, alEditar, alCargarEjemplo }: Props) {
  const [texto, setTexto] = useState("");
  const [cargandoEjemplo, setCargandoEjemplo] = useState(false);
  const [leyendo, setLeyendo] = useState<number | null>(null);
  const [errorTicket, setErrorTicket] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const voz = useVoz((dicho) => alInterpretar(interpretar(dicho, datos, "voz")));

  const hoy = hoyISO();
  const deHoy = useMemo(() => datos.gastos.filter((g) => g.fecha === hoy), [datos.gastos, hoy]);
  const totalHoy = deHoy.reduce((s, g) => s + g.monto, 0);

  function enviarTexto(e: React.FormEvent) {
    e.preventDefault();
    const t = texto.trim();
    if (!t) {
      alInterpretar([borradorVacio("texto")]);
      return;
    }
    alInterpretar(interpretar(t, datos, "texto"));
    setTexto("");
  }

  async function alElegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrorTicket(null);
    setLeyendo(0);
    let borrador: Borrador = { ...borradorVacio("ticket"), ticket_file: file };
    try {
      const lectura = await leerTicket(file, (p) => setLeyendo(p));
      if (lectura.lugar) {
        const [base] = interpretar(`en ${lectura.lugar.nombre}`, datos, "ticket");
        borrador = { ...borrador, ...base, concepto: `Compra en ${base.lugar_nuevo?.nombre ?? lectura.lugar.nombre}` };
        if (base.lugar_nuevo && lectura.lugar.tipo !== "otro") base.lugar_nuevo.tipo = lectura.lugar.tipo;
      }
      borrador = {
        ...borrador,
        monto: lectura.monto,
        fecha: lectura.fecha ?? hoy,
        origen: "ticket",
        texto_original: lectura.texto.slice(0, 600),
        ticket_file: file,
      };
      if (!lectura.monto) setErrorTicket("No alcancé a leer el total; escríbelo en la siguiente pantalla.");
    } catch {
      setErrorTicket("No pude leer el ticket, pero la foto se guarda. Captura el total a mano.");
    } finally {
      setLeyendo(null);
    }
    alInterpretar([borrador]);
  }

  return (
    <div className="pt-2">
      <h1 className="px-1 text-[28px] font-bold leading-tight tracking-tight">¿En qué gastaste?</h1>
      <p className="px-1 pt-1 text-[15px] text-tinta-3">
        Dilo como se lo dirías a alguien: cuánto, en qué y dónde.
      </p>

      {/* micrófono */}
      <section className="mt-6 flex flex-col items-center rounded-[28px] bg-superficie px-5 pb-6 pt-8 shadow-tarjeta">
        <div className="relative grid size-[148px] place-items-center">
          {voz.escuchando && (
            <>
              <span className="onda absolute inset-0 rounded-full bg-acento" />
              <span className="onda onda-2 absolute inset-0 rounded-full bg-acento" />
            </>
          )}
          <button
            onClick={() => (voz.escuchando ? voz.detener() : voz.iniciar())}
            disabled={!voz.soportado}
            aria-label={voz.escuchando ? "Dejar de escuchar" : "Registrar con voz"}
            className="relative grid size-[132px] place-items-center rounded-full bg-acento text-sobre-acento shadow-[0_10px_30px_-8px_var(--acento)] transition-transform active:scale-95 disabled:opacity-40"
          >
            {voz.escuchando ? <Square className="size-10" fill="currentColor" aria-hidden /> : <Mic className="size-14" strokeWidth={2} aria-hidden />}
          </button>
        </div>

        <div className="mt-5 min-h-[52px] w-full text-center">
          {voz.escuchando ? (
            <p className="text-lg font-semibold leading-snug">{voz.parcial || "Te escucho…"}</p>
          ) : voz.error ? (
            <p className="text-sm text-peligro">{voz.error}</p>
          ) : !voz.soportado ? (
            <p className="text-sm text-tinta-3">
              Este navegador no tiene dictado. Usa el micrófono de tu teclado en el campo de abajo, o abre la app en Chrome.
            </p>
          ) : (
            <p className="text-sm text-tinta-3">Toca y habla. Por ejemplo:</p>
          )}
        </div>

        {!voz.escuchando && (
          <div className="sin-barra -mx-5 mt-1 flex w-[calc(100%+40px)] gap-2 overflow-x-auto px-5">
            {EJEMPLOS.map((e) => (
              <button
                key={e}
                onClick={() => setTexto(e)}
                className="shrink-0 rounded-full border border-linea px-3 py-1.5 text-[13px] text-tinta-2"
              >
                «{e}»
              </button>
            ))}
          </div>
        )}
      </section>

      {/* texto y ticket */}
      <form onSubmit={enviarTexto} className="mt-3 flex items-center gap-2 rounded-2xl bg-superficie p-2 pl-4 shadow-tarjeta">
        <PenLine className="size-5 shrink-0 text-tinta-3" aria-hidden />
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="O escríbelo: 120 de uber"
          enterKeyHint="send"
          className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-tinta-3"
        />
        <button
          aria-label="Registrar texto"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-tinta text-fondo"
        >
          <Send className="size-5" aria-hidden />
        </button>
      </form>

      <button
        onClick={() => archivo.current?.click()}
        disabled={leyendo !== null}
        className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-superficie p-4 text-left shadow-tarjeta disabled:opacity-80"
      >
        <span className="grid size-12 shrink-0 place-items-center">
          {leyendo !== null ? <LoaderCircle className="size-6 animate-spin text-acento" aria-hidden /> : <Icono3D nombre="u-camara" className="size-12" />}
        </span>
        <span className="flex-1">
          <span className="block font-semibold">
            {leyendo !== null ? `Leyendo el ticket… ${Math.round(leyendo * 100)} %` : "Foto del ticket"}
          </span>
          <span className="block text-[13px] text-tinta-3">
            {leyendo !== null ? "Se lee en tu teléfono, sin enviar datos a nadie." : "Leo el total, la fecha y la tienda."}
          </span>
        </span>
      </button>
      <input ref={archivo} type="file" accept="image/*" capture="environment" className="hidden" onChange={alElegirFoto} />
      {errorTicket && <p className="mt-2 px-1 text-sm text-peligro">{errorTicket}</p>}

      {!cargando && datos.gastos.length === 0 && (
        <section className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-acento/50 bg-acento-fondo p-4">
          <Icono3D nombre="u-brillos" className="size-9 shrink-0" />
          <p className="flex-1 text-[14px] leading-snug">¿Quieres ver cómo se ve con dos meses de gastos?</p>
          <button
            disabled={cargandoEjemplo}
            onClick={async () => {
              setCargandoEjemplo(true);
              await alCargarEjemplo();
              setCargandoEjemplo(false);
            }}
            className="shrink-0 rounded-xl bg-acento px-3.5 py-2 text-[13.5px] font-bold text-sobre-acento disabled:opacity-60"
          >
            {cargandoEjemplo ? "Cargando…" : "Ver ejemplo"}
          </button>
        </section>
      )}

      {/* hoy */}
      <section className="mt-7">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 className="text-[17px] font-bold">Hoy</h2>
          <span className="cifra text-[15px] font-semibold text-tinta-2">{dinero(totalHoy)}</span>
        </div>
        {cargando && !datos.gastos.length ? (
          <p className="px-1 text-sm text-tinta-3">Cargando…</p>
        ) : deHoy.length ? (
          <ul className="overflow-hidden rounded-2xl bg-superficie shadow-tarjeta">
            {deHoy.map((g) => (
              <FilaGasto key={g.id} gasto={g} datos={datos} alTocar={() => alEditar([borradorDeGasto(g)])} />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-linea px-4 py-5 text-center text-sm text-tinta-3">
            Nada registrado hoy. Tu primer gasto del día va arriba.
          </p>
        )}
      </section>
    </div>
  );
}
