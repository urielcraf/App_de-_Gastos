const ZONA = "America/Mexico_City";

/** Fecha de hoy en CDMX como YYYY-MM-DD. */
export function hoyISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
}

/** Convierte YYYY-MM-DD a Date (mediodía UTC, para no brincar de día). */
export function aFecha(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function aISO(f: Date): string {
  return f.toISOString().slice(0, 10);
}

export function sumarDias(iso: string, dias: number): string {
  const f = aFecha(iso);
  f.setUTCDate(f.getUTCDate() + dias);
  return aISO(f);
}

/** 0 = lunes … 6 = domingo */
export function diaSemana(iso: string): number {
  return (aFecha(iso).getUTCDay() + 6) % 7;
}

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const DIAS_PLURAL = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábados", "domingos"];
export const DIAS_CORTOS =["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "hoy", "ayer", "lun 8 dic" */
export function fechaCorta(iso: string): string {
  const hoy = hoyISO();
  if (iso === hoy) return "Hoy";
  if (iso === sumarDias(hoy, -1)) return "Ayer";
  const f = aFecha(iso);
  const dia = DIAS_CORTOS[diaSemana(iso)].toLowerCase();
  const mes = MESES[f.getUTCMonth()].slice(0, 3);
  const anio = iso.slice(0, 4) === hoy.slice(0, 4) ? "" : ` ${iso.slice(0, 4)}`;
  return `${dia} ${f.getUTCDate()} ${mes}${anio}`;
}

/** "2026-12" → "diciembre 2026" */
export function nombreMes(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MESES[m - 1]} ${y}`;
}

export function mesDe(iso: string): string {
  return iso.slice(0, 7);
}

export function moverMes(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const f = new Date(Date.UTC(y, m - 1 + delta, 1));
  return f.toISOString().slice(0, 7);
}

export function diasDelMes(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

const pesos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});
const pesosRedondo = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export function dinero(n: number, redondo = false): string {
  // enteros sin centavos ($250); con centavos, siempre dos ($1,240.50)
  return (redondo || Number.isInteger(Math.round(n * 100) / 100) ? pesosRedondo : pesos).format(n);
}
