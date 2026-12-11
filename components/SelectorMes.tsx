import { ChevronLeft, ChevronRight } from "lucide-react";
import { hoyISO, mesDe, moverMes, nombreMes } from "@/lib/fechas";

export default function SelectorMes({ mes, alCambiar }: { mes: string; alCambiar: (m: string) => void }) {
  const actual = mesDe(hoyISO());
  return (
    <div className="flex items-center justify-between rounded-2xl bg-superficie p-1.5 shadow-tarjeta">
      <button onClick={() => alCambiar(moverMes(mes, -1))} aria-label="Mes anterior" className="grid size-10 place-items-center rounded-xl text-tinta-2 active:bg-superficie-2">
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <p className="text-[16px] font-bold first-letter:uppercase">{nombreMes(mes)}</p>
      <button
        onClick={() => alCambiar(moverMes(mes, 1))}
        disabled={mes >= actual}
        aria-label="Mes siguiente"
        className="grid size-10 place-items-center rounded-xl text-tinta-2 active:bg-superficie-2 disabled:opacity-25"
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}
