import { Receipt } from "lucide-react";
import { dinero } from "@/lib/fechas";
import type { Datos } from "@/lib/datos";
import type { Gasto } from "@/lib/tipos";
import { IconoCategoria } from "./Iconos";

const METODO: Record<string, string> = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia", otro: "Otro" };

export default function FilaGasto({ gasto, datos, alTocar }: { gasto: Gasto; datos: Datos; alTocar: () => void }) {
  const cat = datos.categorias.find((c) => c.id === gasto.categoria_id);
  const lugar = datos.lugares.find((l) => l.id === gasto.lugar_id);
  const detalle = [lugar?.nombre, gasto.metodo_pago ? METODO[gasto.metodo_pago] : null].filter(Boolean).join(" · ");
  return (
    <li className="border-b border-linea last:border-0">
      <button onClick={alTocar} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-superficie-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-superficie-2 text-tinta-2">
          <IconoCategoria icono={cat?.icono} className="size-[19px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 truncate font-semibold">
            <span className="truncate">{gasto.concepto || cat?.nombre || "Gasto"}</span>
            {gasto.ticket_path && <Receipt className="size-3.5 shrink-0 text-tinta-3" aria-label="con ticket" />}
          </span>
          <span className="block truncate text-[13px] text-tinta-3">{detalle || cat?.nombre || "Sin categoría"}</span>
        </span>
        <span className="cifra shrink-0 text-[16px] font-bold">{dinero(gasto.monto)}</span>
      </button>
    </li>
  );
}
