import { supabase } from "./supabase";
import { normalizar, palabrasClave } from "./texto";
import { comprimirImagen } from "./imagen";
import type { Borrador, Categoria, Gasto, Lugar, Regla, TipoLugar } from "./tipos";

export interface Datos {
  categorias: Categoria[];
  lugares: Lugar[];
  gastos: Gasto[];
  reglas: Regla[];
}

export async function cargarTodo(): Promise<Datos> {
  const datos = await consultarTodo();
  if (datos.categorias.length) return datos;
  // primera vez en este dispositivo: crear las categorías base
  await supabase().rpc("preparar_cuenta");
  return consultarTodo();
}

async function consultarTodo(): Promise<Datos> {
  const sb = supabase();
  const [c, l, g, r] = await Promise.all([
    sb.from("categorias").select("id,nombre,icono,orden").order("orden"),
    sb.from("lugares").select("id,nombre,tipo,zona,lat,lng,categoria_id").order("nombre"),
    sb
      .from("gastos")
      .select("id,monto,concepto,categoria_id,lugar_id,fecha,metodo_pago,origen,texto_original,ticket_path,created_at,ejemplo")
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5000),
    sb.from("reglas").select("palabra,categoria_id,usos"),
  ]);
  const error = c.error ?? l.error ?? g.error ?? r.error;
  if (error) throw new Error(error.message);
  return {
    categorias: (c.data ?? []) as Categoria[],
    lugares: (l.data ?? []) as Lugar[],
    gastos: ((g.data ?? []) as Gasto[]).map((x) => ({ ...x, monto: Number(x.monto) })),
    reglas: (r.data ?? []) as Regla[],
  };
}

/** Crea el lugar si no existe (sin duplicar por mayúsculas/acentos) y devuelve su id. */
export async function asegurarLugar(
  nombre: string,
  tipo: TipoLugar,
  lugares: Lugar[],
  extra?: { lat?: number; lng?: number },
): Promise<string> {
  const limpio = nombre.trim();
  const existente = lugares.find((l) => normalizar(l.nombre) === normalizar(limpio));
  if (existente) return existente.id;
  const sb = supabase();
  const { data, error } = await sb
    .from("lugares")
    .insert({ nombre: limpio, tipo, lat: extra?.lat ?? null, lng: extra?.lng ?? null })
    .select("id")
    .single();
  if (!error && data) return data.id as string;
  if (error?.code === "23505") {
    const { data: ya } = await sb.from("lugares").select("id").ilike("nombre", limpio).limit(1).single();
    if (ya) return ya.id as string;
  }
  throw new Error(error?.message ?? "No se pudo guardar el lugar");
}

export async function subirTicket(file: Blob): Promise<string> {
  const sb = supabase();
  const { data: sesion } = await sb.auth.getUser();
  const uid = sesion.user?.id;
  if (!uid) throw new Error("Sesión vencida");
  const blob = await comprimirImagen(file as File);
  const ext = blob.type === "image/jpeg" ? "jpg" : (blob.type.split("/")[1] ?? "jpg");
  const ruta = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("tickets").upload(ruta, blob, {
    contentType: blob.type || "image/jpeg",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return ruta;
}

export async function urlTicket(ruta: string): Promise<string | null> {
  const { data } = await supabase().storage.from("tickets").createSignedUrl(ruta, 60 * 10);
  return data?.signedUrl ?? null;
}

/** Guarda (o actualiza) los gastos confirmados y aprende de las correcciones. */
export async function guardarBorradores(borradores: Borrador[], datos: Datos): Promise<void> {
  const sb = supabase();
  const lugaresNuevos = new Map<string, string>();
  let rutaTicket: string | null = null;

  for (const b of borradores) {
    if (!b.monto || b.monto <= 0) throw new Error("Falta el monto");

    let lugarId = b.lugar_id;
    if (!lugarId && b.lugar_nuevo?.nombre.trim()) {
      const clave = normalizar(b.lugar_nuevo.nombre);
      lugarId = lugaresNuevos.get(clave) ?? (await asegurarLugar(b.lugar_nuevo.nombre, b.lugar_nuevo.tipo, datos.lugares));
      lugaresNuevos.set(clave, lugarId);
    }

    let ticket = b.ticket_path ?? null;
    if (b.ticket_file) {
      rutaTicket = rutaTicket ?? (await subirTicket(b.ticket_file));
      ticket = rutaTicket;
    }

    const fila = {
      monto: Math.round(b.monto * 100) / 100,
      concepto: b.concepto.trim(),
      categoria_id: b.categoria_id,
      lugar_id: lugarId,
      fecha: b.fecha,
      metodo_pago: b.metodo_pago,
      origen: b.origen,
      texto_original: b.texto_original,
      ticket_path: ticket,
    };
    const { error } = b.id
      ? await sb.from("gastos").update(fila).eq("id", b.id)
      : await sb.from("gastos").insert(fila);
    if (error) throw new Error(error.message);

    // Si corregiste la categoría, la app aprende las palabras del concepto.
    if (b.categoria_id && b.categoria_id !== b.categoria_sugerida) {
      const palabras = palabrasClave(b.concepto);
      if (palabras.length) await sb.rpc("aprender_regla", { p_palabras: palabras, p_categoria: b.categoria_id });
    }
  }
}

export async function borrarGasto(g: Pick<Gasto, "id" | "ticket_path">): Promise<void> {
  const sb = supabase();
  const { error } = await sb.from("gastos").delete().eq("id", g.id);
  if (error) throw new Error(error.message);
  if (g.ticket_path) await sb.storage.from("tickets").remove([g.ticket_path]);
}

export async function guardarLugar(l: Partial<Lugar> & { nombre: string; tipo: TipoLugar }): Promise<void> {
  const sb = supabase();
  const fila = {
    nombre: l.nombre.trim(),
    tipo: l.tipo,
    zona: l.zona?.trim() || null,
    categoria_id: l.categoria_id ?? null,
    lat: l.lat ?? null,
    lng: l.lng ?? null,
  };
  const { error } = l.id
    ? await sb.from("lugares").update(fila).eq("id", l.id)
    : await sb.from("lugares").insert(fila);
  if (error) throw new Error(error.code === "23505" ? "Ya tienes un lugar con ese nombre" : error.message);
}

/** ~40 gastos de muestra de los últimos dos meses (se pueden quitar después). */
export async function cargarEjemplo(): Promise<void> {
  const { error } = await supabase().rpc("cargar_ejemplo");
  if (error) throw new Error(error.message);
}

export async function borrarEjemplo(): Promise<void> {
  const { error } = await supabase().rpc("borrar_ejemplo");
  if (error) throw new Error(error.message);
}

export async function borrarLugar(id: string): Promise<void> {
  const { error } = await supabase().from("lugares").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function crearCategoria(nombre: string, icono: string, orden: number): Promise<string> {
  const { data, error } = await supabase()
    .from("categorias")
    .insert({ nombre: nombre.trim(), icono, orden })
    .select("id")
    .single();
  if (error) throw new Error(error.code === "23505" ? "Ya existe esa categoría" : error.message);
  return data.id as string;
}
