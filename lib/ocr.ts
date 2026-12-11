import { CADENAS, type Clave } from "./diccionario";
import { normalizar, tituloLugar } from "./texto";
import { hoyISO, MESES } from "./fechas";
import type { TipoLugar } from "./tipos";

export interface LecturaTicket {
  monto: number | null;
  fecha: string | null;
  lugar: { nombre: string; tipo: TipoLugar; clave?: Clave } | null;
  texto: string;
}

/**
 * Lee el ticket en el propio teléfono con Tesseract (gratis, sin API).
 * La primera vez descarga el modelo de español (~2 MB) y luego queda en caché.
 */
export async function leerTicket(imagen: Blob, alAvanzar?: (p: number) => void): Promise<LecturaTicket> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("spa", 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") alAvanzar?.(m.progress);
    },
  });
  try {
    const { data } = await worker.recognize(imagen);
    return analizarTicket(data.text ?? "");
  } finally {
    await worker.terminate();
  }
}

const MONTO_RE = /\$?\s*(\d{1,3}(?:[,\s]\d{3})*[.,]\d{2}|\d+[.,]\d{2})(?!\d)/g;

function montosDe(linea: string): number[] {
  const out: number[] = [];
  for (const m of linea.matchAll(MONTO_RE)) {
    const crudo = m[1].replace(/\s/g, "");
    // "1,234.50" o "1.234,50" o "245.00"
    const limpio = /,\d{2}$/.test(crudo) ? crudo.replace(/\./g, "").replace(",", ".") : crudo.replace(/,/g, "");
    const n = Number(limpio);
    if (Number.isFinite(n) && n > 0 && n < 1_000_000) out.push(n);
  }
  return out;
}

export function analizarTicket(texto: string): LecturaTicket {
  const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const norm = lineas.map(normalizar);

  // ── total ──
  let monto: number | null = null;
  const lineasTotal = norm
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => /t[o0]ta[l1]|importe|a pagar|neto/.test(l) && !/sub ?t[o0]ta[l1]|art[il1]culos|piezas|ahorr|i\.?v\.?a|descuento|cambio/.test(l));
  for (const { i } of lineasTotal) {
    const candidatos = [...montosDe(lineas[i]), ...(lineas[i + 1] ? montosDe(lineas[i + 1]) : [])];
    const valor = montosDe(lineas[i]).at(-1) ?? candidatos[0];
    if (valor && (monto === null || valor > monto)) monto = valor;
  }
  if (monto === null) {
    const todos = lineas
      .filter((_, i) => !/efectivo|cambio|recibido|pago con|su pago/.test(norm[i]))
      .flatMap(montosDe);
    if (todos.length) monto = Math.max(...todos);
  }

  // ── fecha ──
  let fecha: string | null = null;
  const hoy = hoyISO();
  const anioActual = Number(hoy.slice(0, 4));
  const valida = (y: number, m: number, d: number) => {
    if (y < 100) y += 2000;
    if (m < 1 || m > 12 || d < 1 || d > 31 || y < anioActual - 2 || y > anioActual) return null;
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return iso <= hoy ? iso : null;
  };
  for (const l of norm) {
    let m = l.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) fecha = valida(+m[1], +m[2], +m[3]);
    if (!fecha && (m = l.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) fecha = valida(+m[3], +m[2], +m[1]);
    if (!fecha && (m = l.match(/(\d{1,2})[-/. ]+([a-z]{3})[a-z]*[-/. ]+(\d{2,4})/))) {
      const mes = MESES.findIndex((x) => x.slice(0, 3) === m![2]);
      if (mes >= 0) fecha = valida(+m[3], mes + 1, +m[1]);
    }
    if (fecha) break;
  }

  // ── tienda ──
  let lugar: LecturaTicket["lugar"] = null;
  const cabecera = " " + norm.slice(0, 10).join(" ").replace(/[^a-z0-9&' ]/g, " ").replace(/\s+/g, " ") + " ";
  let mejor = 0;
  for (const c of CADENAS) {
    for (const alias of c.alias) {
      if (alias.length > mejor && cabecera.includes(` ${alias} `)) {
        lugar = { nombre: c.nombre, tipo: c.tipo, clave: c.clave };
        mejor = alias.length;
      }
    }
  }
  if (!lugar) {
    const primera = lineas.slice(0, 4).find((l) => {
      const letras = l.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, "");
      return letras.trim().length >= 4 && letras.length / l.length > 0.8 && l.length <= 32;
    });
    if (primera) lugar = { nombre: tituloLugar(primera.toLowerCase()), tipo: "otro" };
  }

  return { monto, fecha, lugar, texto };
}
