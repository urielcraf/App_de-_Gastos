/** minúsculas y sin acentos, para comparar */
export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`´]/g, "'")
    .trim();
}

export function capitalizar(s: string): string {
  const t = s.trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

/** "bodega aurrera" → "Bodega Aurrera" (respeta siglas como OXXO o HEB) */
export function tituloLugar(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((p) => (p.length <= 3 && /^[a-z]+$/i.test(p) && p === p.toUpperCase() ? p : capitalizar(p)))
    .join(" ");
}

export const VACIAS = new Set([
  "de", "del", "en", "el", "la", "los", "las", "lo", "por", "para", "con", "y", "e", "o",
  "un", "una", "unos", "unas", "que", "me", "mi", "mis", "a", "al", "se", "le", "les",
  "su", "sus", "es", "fue", "fueron", "son", "muy", "mas", "ya", "como", "pero",
]);

/** Palabras con significado del concepto, para aprender reglas. */
export function palabrasClave(concepto: string): string[] {
  return Array.from(
    new Set(
      normalizar(concepto)
        .split(/[^a-z0-9ñ]+/)
        .filter((w) => w.length >= 3 && !VACIAS.has(w) && !/^\d+$/.test(w)),
    ),
  );
}

// ───────────── Números dichos con palabras ─────────────
const UNIDADES: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
  ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21,
  veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24,
  veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80,
  noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300,
  trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500,
  seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800,
  ochocientas: 800, novecientos: 900, novecientas: 900,
};

function esNumeroPalabra(w: string): boolean {
  return w in UNIDADES || w === "mil" || w === "millon" || w === "millones";
}

export interface Token {
  orig: string;
  norm: string;
  usado: boolean;
}

export function tokenizar(texto: string): Token[] {
  const crudos = texto
    .replace(/([;:!?¿¡()])/g, " $1 ")
    // la coma separa, salvo dentro de un número ("1,299.50")
    .replace(/,(?!\d{3}(?:\D|$))/g, " , ")
    .split(/\s+/)
    .filter(Boolean);
  const salida: Token[] = [];
  for (const c of crudos) {
    const orig = c.replace(/^[.]+|[.]+$/g, "");
    if (!orig) continue;
    salida.push({ orig, norm: normalizar(orig), usado: false });
  }
  return unirNumerosEnPalabras(salida);
}

/** "doscientos cincuenta" → "250", "2 mil" → "2000", "mil quinientos" → "1500" */
function unirNumerosEnPalabras(tokens: Token[]): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    const esDigito = /^\d+$/.test(t.norm);
    const sigEsMil = tokens[i + 1] && /^(mil|millon|millones)$/.test(tokens[i + 1].norm);
    if (!esNumeroPalabra(t.norm) && !(esDigito && sigEsMil)) {
      out.push(t);
      i++;
      continue;
    }
    let total = 0;
    let actual = 0;
    let j = i;
    let palabras = 0;
    while (j < tokens.length) {
      const w = tokens[j].norm;
      if (j === i && esDigito) {
        actual = Number(w);
      } else if (w === "mil") {
        total += (actual || 1) * 1000;
        actual = 0;
      } else if (w === "millon" || w === "millones") {
        total += (actual || 1) * 1_000_000;
        actual = 0;
      } else if (w in UNIDADES) {
        actual += UNIDADES[w];
      } else if (
        w === "y" &&
        j > i &&
        tokens[j + 1] &&
        tokens[j + 1].norm in UNIDADES &&
        UNIDADES[tokens[j + 1].norm] < 10
      ) {
        // "treinta y cinco"
      } else {
        break;
      }
      palabras++;
      j++;
    }
    const valor = total + actual;
    const soloArticulo = palabras === 1 && /^(un|una|uno)$/.test(t.norm);
    if (soloArticulo) {
      out.push(t);
      i++;
      continue;
    }
    out.push({ orig: String(valor), norm: String(valor), usado: false });
    i = j;
  }
  return out;
}

/** "$1,250.50" / "1250" / "250mxn" → número; null si no es monto */
export function leerMonto(norm: string): number | null {
  const s = norm.replace(/^\$/, "").replace(/(mxn|pesos?)$/, "");
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) return Number(s.replace(/,/g, ""));
  if (/^\d+([.,]\d{1,2})?$/.test(s)) return Number(s.replace(",", "."));
  return null;
}
