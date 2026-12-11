export type TipoLugar =
  | "super"
  | "tianguis"
  | "mercado"
  | "tienda"
  | "restaurante"
  | "cafe"
  | "farmacia"
  | "gasolinera"
  | "en_linea"
  | "servicio"
  | "otro";

export type MetodoPago = "efectivo" | "tarjeta" | "transferencia" | "otro";
export type Origen = "voz" | "texto" | "ticket";

export interface Categoria {
  id: string;
  nombre: string;
  icono: string;
  orden: number;
}

export interface Lugar {
  id: string;
  nombre: string;
  tipo: TipoLugar;
  zona: string | null;
  lat: number | null;
  lng: number | null;
  categoria_id: string | null;
}

export interface Gasto {
  id: string;
  monto: number;
  concepto: string;
  categoria_id: string | null;
  lugar_id: string | null;
  fecha: string; // YYYY-MM-DD
  metodo_pago: MetodoPago | null;
  origen: Origen;
  texto_original: string | null;
  ticket_path: string | null;
  created_at: string;
  ejemplo: boolean;
}

export interface Regla {
  palabra: string;
  categoria_id: string;
  usos: number;
}

/** Lo que entiende el intérprete antes de que la persona confirme. */
export interface Borrador {
  /** id del gasto si se está editando uno existente */
  id?: string;
  monto: number | null;
  concepto: string;
  categoria_id: string | null;
  /** categoría que propuso la app (para aprender si la cambian) */
  categoria_sugerida: string | null;
  lugar_id: string | null;
  /** lugar que no existe aún y se creará al guardar */
  lugar_nuevo: { nombre: string; tipo: TipoLugar } | null;
  fecha: string;
  metodo_pago: MetodoPago | null;
  origen: Origen;
  texto_original: string | null;
  ticket_file?: File | null;
  ticket_path?: string | null;
}

export const TIPOS_LUGAR: { id: TipoLugar; nombre: string }[] = [
  { id: "super", nombre: "Súper" },
  { id: "tianguis", nombre: "Tianguis" },
  { id: "mercado", nombre: "Mercado" },
  { id: "tienda", nombre: "Tienda" },
  { id: "restaurante", nombre: "Restaurante" },
  { id: "cafe", nombre: "Café" },
  { id: "farmacia", nombre: "Farmacia" },
  { id: "gasolinera", nombre: "Gasolinera" },
  { id: "en_linea", nombre: "En línea" },
  { id: "servicio", nombre: "Servicio" },
  { id: "otro", nombre: "Otro" },
];

export const METODOS: { id: MetodoPago; nombre: string }[] = [
  { id: "efectivo", nombre: "Efectivo" },
  { id: "tarjeta", nombre: "Tarjeta" },
  { id: "transferencia", nombre: "Transferencia" },
];
