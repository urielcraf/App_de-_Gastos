import { tokenizar, leerMonto, normalizar, capitalizar, tituloLugar, VACIAS, type Token } from "./texto";
import {
  FRASES_CATEGORIA, CADENAS, GENERICOS, CLAVE_POR_TIPO, ICONO_DE_CLAVE, type Clave,
} from "./diccionario";
import { hoyISO, sumarDias, diaSemana, MESES } from "./fechas";
import type { Borrador, Categoria, Gasto, Lugar, MetodoPago, Origen, Regla, TipoLugar } from "./tipos";

export interface Contexto {
  categorias: Categoria[];
  lugares: Lugar[];
  reglas: Regla[];
  gastos: Gasto[];
}

export function categoriaPorClave(clave: Clave, categorias: Categoria[]): string | null {
  const icono = ICONO_DE_CLAVE[clave];
  return categorias.find((c) => c.icono === icono)?.id ?? null;
}

const SEPARADORES = new Set(["y", ",", ";", "tambien", "ademas", "luego", "aparte", "mas"]);
const MONEDA = new Set(["pesos", "peso", "varos", "baros", "mxn", "morlacos", "lucas", "$"]);
const RELLENO = new Set([
  "gaste", "gastamos", "gastaste", "gasto", "gastos", "pague", "pagamos", "pago", "compre",
  "compramos", "fueron", "fue", "son", "registra", "registrar", "anota", "anotar", "apunta",
  "agrega", "agregar", "pon", "ponle", "cobraron", "cobran", "costo", "salio", "salieron",
  "total", "aproximadamente", "como", "unos", "unas", "mas", "o", "menos",
]);
const DIAS_NORM = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

// ───────────── utilidades sobre tokens ─────────────
function libre(t: Token | undefined): t is Token {
  return !!t && !t.usado;
}

function usar(tokens: Token[], desde: number, cuantos: number) {
  for (let k = desde; k < desde + cuantos && k < tokens.length; k++) tokens[k].usado = true;
}

/** índice donde empieza la frase (todas sus palabras libres), o -1 */
function buscarFrase(tokens: Token[], frase: string[]): number {
  outer: for (let i = 0; i + frase.length <= tokens.length; i++) {
    for (let k = 0; k < frase.length; k++) {
      const t = tokens[i + k];
      if (t.usado || t.norm.replace(/'/g, "") !== frase[k].replace(/'/g, "")) continue outer;
    }
    return i;
  }
  return -1;
}

function usarArticuloPrevio(tokens: Token[], i: number, palabras: string[]) {
  let k = i - 1;
  while (k >= 0 && !tokens[k].usado && palabras.includes(tokens[k].norm)) {
    tokens[k].usado = true;
    k--;
  }
}

function esPalabraDeCategoria(norm: string): boolean {
  return FRASES_CATEGORIA.some((f) => f.frase.length === 1 && f.frase[0] === norm);
}

// ───────────── fecha ─────────────
function detectarFecha(tokens: Token[]): string | null {
  const hoy = hoyISO();
  let i = buscarFrase(tokens, ["antes", "de", "ayer"]);
  if (i >= 0) { usar(tokens, i, 3); usarArticuloPrevio(tokens, i, ["de"]); return sumarDias(hoy, -2); }
  for (const w of ["antier", "anteayer", "antenoche"]) {
    i = buscarFrase(tokens, [w]);
    if (i >= 0) { usar(tokens, i, 1); return sumarDias(hoy, -2); }
  }
  i = buscarFrase(tokens, ["ayer"]);
  if (i >= 0) { usar(tokens, i, 1); usarArticuloPrevio(tokens, i, ["de"]); return sumarDias(hoy, -1); }
  i = buscarFrase(tokens, ["hoy"]);
  if (i >= 0) { usar(tokens, i, 1); return hoy; }

  // "hace 3 días", "hace una semana"
  i = buscarFrase(tokens, ["hace"]);
  if (i >= 0 && tokens[i + 1] && tokens[i + 2]) {
    const n = /^\d+$/.test(tokens[i + 1].norm) ? Number(tokens[i + 1].norm)
      : /^(un|una)$/.test(tokens[i + 1].norm) ? 1 : null;
    const unidad = tokens[i + 2].norm;
    if (n !== null && /^dias?$/.test(unidad)) { usar(tokens, i, 3); return sumarDias(hoy, -n); }
    if (n !== null && /^semanas?$/.test(unidad)) { usar(tokens, i, 3); return sumarDias(hoy, -7 * n); }
  }

  // "el 5 de diciembre", "5 de dic"
  for (let k = 0; k + 2 < tokens.length; k++) {
    const [a, b, c] = [tokens[k], tokens[k + 1], tokens[k + 2]];
    if (!libre(a) || !libre(b) || !libre(c)) continue;
    if (!/^\d{1,2}$/.test(a.norm) || b.norm !== "de") continue;
    const mes = MESES.findIndex((m) => m === c.norm || m.slice(0, 3) === c.norm);
    const dia = Number(a.norm);
    if (mes < 0 || dia < 1 || dia > 31) continue;
    let anio = Number(hoy.slice(0, 4));
    let iso = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    if (iso > hoy) { anio -= 1; iso = `${anio}-${iso.slice(5)}`; }
    usar(tokens, k, 3);
    usarArticuloPrevio(tokens, k, ["el", "dia", "del"]);
    return iso;
  }

  // "el lunes", "el sábado pasado"
  for (let k = 0; k < tokens.length; k++) {
    const d = DIAS_NORM.indexOf(tokens[k].norm);
    if (d < 0 || tokens[k].usado) continue;
    const hoyDia = diaSemana(hoy);
    let atras = (hoyDia - d + 7) % 7;
    if (atras === 0) atras = 7;
    usar(tokens, k, 1);
    usarArticuloPrevio(tokens, k, ["el", "este", "pasado"]);
    if (tokens[k + 1]?.norm === "pasado") tokens[k + 1].usado = true;
    return sumarDias(hoy, -atras);
  }
  return null;
}

// ───────────── forma de pago ─────────────
function detectarMetodo(tokens: Token[]): MetodoPago | null {
  const grupos: [MetodoPago, string[]][] = [
    ["tarjeta", ["tarjeta", "credito", "debito", "tdc", "tdd", "visa", "mastercard", "amex"]],
    ["efectivo", ["efectivo", "cash", "billete", "billetes"]],
    ["transferencia", ["transferencia", "transferi", "spei", "deposito", "deposite"]],
  ];
  for (const [metodo, palabras] of grupos) {
    for (let k = 0; k < tokens.length; k++) {
      if (tokens[k].usado || !palabras.includes(tokens[k].norm)) continue;
      tokens[k].usado = true;
      // "con tarjeta de crédito", "en efectivo", "pagué con"
      usarArticuloPrevio(tokens, k, ["con", "en", "por", "la", "mi", "una"]);
      let j = k + 1;
      while (tokens[j] && !tokens[j].usado && ["de", "credito", "debito"].includes(tokens[j].norm)) {
        tokens[j].usado = true;
        j++;
      }
      return metodo;
    }
  }
  return null;
}

// ───────────── monto ─────────────
function candidatosMonto(tokens: Token[]): number[] {
  const idx: number[] = [];
  tokens.forEach((t, k) => {
    if (!t.usado && leerMonto(t.norm) !== null) idx.push(k);
  });
  return idx;
}

function detectarMonto(tokens: Token[]): number | null {
  const idx = candidatosMonto(tokens);
  if (!idx.length) return null;
  const conMoneda = idx.filter(
    (k) => MONEDA.has(tokens[k + 1]?.norm ?? "") || tokens[k - 1]?.norm === "$" || /^\$/.test(tokens[k].norm),
  );
  const pool = conMoneda.length ? conMoneda : idx;
  let mejor = pool[0];
  for (const k of pool) if ((leerMonto(tokens[k].norm) ?? 0) > (leerMonto(tokens[mejor].norm) ?? 0)) mejor = k;
  tokens[mejor].usado = true;
  if (MONEDA.has(tokens[mejor + 1]?.norm ?? "")) tokens[mejor + 1].usado = true;
  if (tokens[mejor - 1]?.norm === "$") tokens[mejor - 1].usado = true;
  // "y 50 centavos"
  const valor = leerMonto(tokens[mejor].norm);
  return valor && valor > 0 ? Math.round(valor * 100) / 100 : null;
}

// ───────────── lugar ─────────────
interface LugarHallado {
  id: string | null;
  nombre: string;
  tipo: TipoLugar;
  clave?: Clave;
}

function detectarLugar(tokens: Token[], lugares: Lugar[]): LugarHallado | null {
  type Opcion = { i: number; largo: number; prioridad: number; hallado: LugarHallado };
  const opciones: Opcion[] = [];

  for (const l of lugares) {
    const frase = normalizar(l.nombre).split(/\s+/);
    const i = buscarFrase(tokens, frase);
    if (i >= 0) opciones.push({ i, largo: frase.length, prioridad: 3, hallado: { id: l.id, nombre: l.nombre, tipo: l.tipo } });
  }
  for (const c of CADENAS) {
    for (const alias of c.alias) {
      const frase = alias.split(" ");
      const i = buscarFrase(tokens, frase);
      if (i >= 0) opciones.push({ i, largo: frase.length, prioridad: 2, hallado: { id: null, nombre: c.nombre, tipo: c.tipo, clave: c.clave } });
    }
  }
  for (const g of GENERICOS) {
    for (const alias of g.alias) {
      const frase = alias.split(" ");
      const i = buscarFrase(tokens, frase);
      if (i >= 0) opciones.push({ i, largo: frase.length, prioridad: 1, hallado: { id: null, nombre: g.nombre, tipo: g.tipo, clave: g.clave } });
    }
  }

  if (opciones.length) {
    opciones.sort((a, b) => b.largo - a.largo || b.prioridad - a.prioridad);
    const o = opciones[0];
    usar(tokens, o.i, o.largo);
    usarArticuloPrevio(tokens, o.i, ["en", "el", "la", "los", "las", "del", "al", "de"]);
    // "fonda de Doña Mary": un genérico seguido de un nombre propio
    if (o.prioridad === 1) {
      const extra = nombrePropioDespues(tokens, o.i + o.largo);
      if (extra) {
        const existente = lugares.find((l) => normalizar(l.nombre) === normalizar(`${o.hallado.nombre} ${extra}`));
        return existente
          ? { id: existente.id, nombre: existente.nombre, tipo: existente.tipo, clave: o.hallado.clave }
          : { ...o.hallado, nombre: `${o.hallado.nombre} ${extra}` };
      }
    }
    if (o.hallado.id === null) {
      // ¿ya lo tiene guardado con ese nombre?
      const existente = lugares.find((l) => normalizar(l.nombre) === normalizar(o.hallado.nombre));
      if (existente) return { ...o.hallado, id: existente.id, nombre: existente.nombre, tipo: existente.tipo };
    }
    return o.hallado;
  }

  // "en la Tienda Don Pepe", "en Liverpool" (con mayúscula del dictado)
  for (let k = 0; k < tokens.length; k++) {
    if (tokens[k].usado || tokens[k].norm !== "en") continue;
    let j = k + 1;
    let conArticulo = false;
    while (tokens[j] && !tokens[j].usado && ["el", "la", "los", "las"].includes(tokens[j].norm)) { j++; conArticulo = true; }
    const primero = tokens[j];
    if (!libre(primero) || !puedeSerNombre(primero)) continue;
    if (!conArticulo && !/^[A-ZÁÉÍÓÚÑ0-9]/.test(primero.orig)) continue;
    const partes: Token[] = [primero];
    let m = j + 1;
    while (partes.length < 4 && tokens[m] && !tokens[m].usado) {
      const t = tokens[m];
      if ((t.norm === "de" || t.norm === "del") && tokens[m + 1] && !tokens[m + 1].usado && puedeSerNombre(tokens[m + 1])
          && /^[A-ZÁÉÍÓÚÑ]/.test(tokens[m + 1].orig)) {
        partes.push(t, tokens[m + 1]);
        m += 2;
        continue;
      }
      if (!puedeSerNombre(t) || !/^[A-ZÁÉÍÓÚÑ]/.test(t.orig)) break;
      partes.push(t);
      m++;
    }
    for (let x = k; x < m; x++) tokens[x].usado = true;
    const nombre = tituloLugar(partes.map((p) => p.orig).join(" "));
    const existente = lugares.find((l) => normalizar(l.nombre) === normalizar(nombre));
    return existente
      ? { id: existente.id, nombre: existente.nombre, tipo: existente.tipo }
      : { id: null, nombre, tipo: "otro" };
  }
  return null;
}

function puedeSerNombre(t: Token): boolean {
  return (
    !VACIAS.has(t.norm) &&
    !SEPARADORES.has(t.norm) &&
    !RELLENO.has(t.norm) &&
    !MONEDA.has(t.norm) &&
    leerMonto(t.norm) === null &&
    !esPalabraDeCategoria(t.norm) &&
    !DIAS_NORM.includes(t.norm) &&
    !["hoy", "ayer", "antier"].includes(t.norm)
  );
}

function nombrePropioDespues(tokens: Token[], i: number): string | null {
  const t0 = tokens[i];
  if (!libre(t0) || !["de", "del", "don", "dona", "la"].includes(t0.norm)) return null;
  const partes: Token[] = [];
  let k = t0.norm === "don" || t0.norm === "dona" ? i : i + 1;
  while (partes.length < 3 && tokens[k] && !tokens[k].usado) {
    const t = tokens[k];
    const nombreDePila = ["don", "dona", "la", "el"].includes(t.norm);
    if (!nombreDePila && (!puedeSerNombre(t) || !/^[A-ZÁÉÍÓÚÑ]/.test(t.orig))) break;
    partes.push(t);
    k++;
  }
  const reales = partes.filter((p) => !["la", "el"].includes(p.norm));
  if (!reales.length || reales.every((p) => ["don", "dona"].includes(p.norm))) return null;
  for (let x = i; x < k; x++) tokens[x].usado = true;
  const prefijo = t0.norm === "del" ? "del " : t0.norm === "de" ? "de " : "";
  return prefijo + partes.map((p) => capitalizar(p.orig)).join(" ");
}

// ───────────── categoría ─────────────
function claveDeFrases(tokens: Token[], soloLibres: boolean): Clave | null {
  for (const { frase, clave } of FRASES_CATEGORIA) {
    outer: for (let i = 0; i + frase.length <= tokens.length; i++) {
      for (let k = 0; k < frase.length; k++) {
        const t = tokens[i + k];
        if ((soloLibres && t.usado) || t.norm !== frase[k]) continue outer;
      }
      return clave;
    }
  }
  return null;
}

function categoriaHabitualDeLugar(lugarId: string, ctx: Contexto): string | null {
  const lugar = ctx.lugares.find((l) => l.id === lugarId);
  if (lugar?.categoria_id) return lugar.categoria_id;
  const cuenta = new Map<string, number>();
  for (const g of ctx.gastos) {
    if (g.lugar_id === lugarId && g.categoria_id) cuenta.set(g.categoria_id, (cuenta.get(g.categoria_id) ?? 0) + 1);
  }
  let mejor: string | null = null;
  let max = 0;
  for (const [id, n] of cuenta) if (n > max) { mejor = id; max = n; }
  return mejor;
}

function elegirCategoria(tokens: Token[], lugar: LugarHallado | null, ctx: Contexto): string | null {
  const cats = ctx.categorias;
  // 1) lo que la app aprendió de tus correcciones
  const reglas = new Map(ctx.reglas.map((r) => [r.palabra, r]));
  let mejorRegla: Regla | null = null;
  for (const t of tokens) {
    if (t.usado) continue;
    const r = reglas.get(t.norm);
    if (r && (!mejorRegla || r.usos > mejorRegla.usos) && cats.some((c) => c.id === r.categoria_id)) mejorRegla = r;
  }
  if (mejorRegla) return mejorRegla.categoria_id;
  // 2) palabras del concepto
  const porPalabra = claveDeFrases(tokens, true);
  if (porPalabra) return categoriaPorClave(porPalabra, cats);
  // 3) lo que sueles comprar en ese lugar
  if (lugar?.id) {
    const habitual = categoriaHabitualDeLugar(lugar.id, ctx);
    if (habitual) return habitual;
  }
  // 4) por el tipo de lugar
  const claveLugar = lugar?.clave ?? (lugar ? CLAVE_POR_TIPO[lugar.tipo] : undefined);
  if (claveLugar) return categoriaPorClave(claveLugar, cats);
  // 5) cualquier pista en el texto completo
  const cualquiera = claveDeFrases(tokens, false);
  if (cualquiera) return categoriaPorClave(cualquiera, cats);
  return categoriaPorClave("otros", cats);
}

// ───────────── concepto ─────────────
function armarConcepto(tokens: Token[]): string {
  const libres = tokens.filter(
    (t) => !t.usado && !RELLENO.has(t.norm) && !MONEDA.has(t.norm) && !/^[,;:!?¿¡()]$/.test(t.norm),
  );
  while (libres.length && (VACIAS.has(libres[0].norm) || SEPARADORES.has(libres[0].norm))) libres.shift();
  while (libres.length && (VACIAS.has(libres[libres.length - 1].norm) || SEPARADORES.has(libres[libres.length - 1].norm))) libres.pop();
  return capitalizar(libres.map((t) => t.orig).join(" ").replace(/\s+/g, " "));
}

// ───────────── principal ─────────────
/**
 * Interpreta lo que dijiste o escribiste. Si hay varios montos separados por
 * "y" o comas ("150 de tacos y 30 de refresco") devuelve un borrador por gasto.
 */
export function interpretar(texto: string, ctx: Contexto, origen: Origen): Borrador[] {
  const tokens = tokenizar(texto);
  // Los nombres de tus lugares van primero: "Tianguis del jueves" no es una fecha.
  const protegidos: Token[] = [];
  for (const l of ctx.lugares) {
    const frase = normalizar(l.nombre).split(/\s+/);
    const i = buscarFrase(tokens, frase);
    if (i >= 0) for (let k = i; k < i + frase.length; k++) { tokens[k].usado = true; protegidos.push(tokens[k]); }
  }
  const fecha = detectarFecha(tokens) ?? hoyISO();
  const metodo = detectarMetodo(tokens);
  for (const t of protegidos) t.usado = false;

  // partir en varios gastos
  const montos = candidatosMonto(tokens);
  const cortes: number[] = [];
  for (let a = 0; a + 1 < montos.length; a++) {
    for (let k = montos[a + 1] - 1; k > montos[a]; k--) {
      if (!tokens[k].usado && SEPARADORES.has(tokens[k].norm)) {
        cortes.push(k);
        break;
      }
    }
  }
  const segmentos: Token[][] = [];
  let inicio = 0;
  for (const c of cortes) {
    segmentos.push(tokens.slice(inicio, c));
    tokens[c].usado = true;
    inicio = c + 1;
  }
  segmentos.push(tokens.slice(inicio));

  const lugares = segmentos.map((seg) => detectarLugar(seg, ctx.lugares));
  const lugarComun = lugares.find(Boolean) ?? null;

  return segmentos.map((seg, n) => {
    const monto = detectarMonto(seg);
    const lugar = lugares[n] ?? lugarComun;
    const categoria = elegirCategoria(seg, lugar, ctx);
    let concepto = armarConcepto(seg);
    if (!concepto) concepto = lugar ? lugar.nombre : ctx.categorias.find((c) => c.id === categoria)?.nombre ?? "Gasto";
    return {
      monto,
      concepto,
      categoria_id: categoria,
      categoria_sugerida: categoria,
      lugar_id: lugar?.id ?? null,
      lugar_nuevo: lugar && !lugar.id ? { nombre: lugar.nombre, tipo: lugar.tipo } : null,
      fecha,
      metodo_pago: metodo,
      origen,
      texto_original: segmentos.length > 1 ? seg.map((t) => t.orig).join(" ") : texto,
    } satisfies Borrador;
  });
}

/** Borrador vacío para capturar a mano. */
export function borradorVacio(origen: Origen): Borrador {
  return {
    monto: null, concepto: "", categoria_id: null, categoria_sugerida: null, lugar_id: null,
    lugar_nuevo: null, fecha: hoyISO(), metodo_pago: null, origen, texto_original: null,
  };
}

export function borradorDeGasto(g: Gasto): Borrador {
  return {
    id: g.id, monto: g.monto, concepto: g.concepto, categoria_id: g.categoria_id,
    categoria_sugerida: g.categoria_id, lugar_id: g.lugar_id, lugar_nuevo: null, fecha: g.fecha,
    metodo_pago: g.metodo_pago, origen: g.origen, texto_original: g.texto_original,
    ticket_path: g.ticket_path,
  };
}
