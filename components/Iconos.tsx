/* eslint-disable @next/next/no-img-element */
import type { TipoLugar } from "@/lib/tipos";

// Íconos 3D: Microsoft Fluent Emoji (licencia MIT), copiados en /public/iconos.
const CATEGORIAS = new Set([
  "cart", "utensils", "coffee", "car", "home", "pill", "ticket", "shirt", "repeat", "book", "paw", "gift", "package", "tag",
]);

export const ICONOS_ELEGIBLES = [...CATEGORIAS];

export function Icono3D({ nombre, className }: { nombre: string; className?: string }) {
  return <img src={`/iconos/${nombre}.png`} alt="" aria-hidden draggable={false} className={`select-none object-contain ${className ?? ""}`} />;
}

export function IconoCategoria({ icono, className }: { icono?: string | null; className?: string }) {
  return <Icono3D nombre={icono && CATEGORIAS.has(icono) ? icono : "tag"} className={className} />;
}

const LUGAR: Record<TipoLugar, string> = {
  super: "cart",
  tianguis: "l-tianguis",
  mercado: "l-mercado",
  tienda: "l-tienda",
  restaurante: "utensils",
  cafe: "coffee",
  farmacia: "pill",
  gasolinera: "l-gasolinera",
  en_linea: "l-en_linea",
  servicio: "l-servicio",
  otro: "l-otro",
};

export function IconoLugar({ tipo, className }: { tipo: TipoLugar; className?: string }) {
  return <Icono3D nombre={LUGAR[tipo] ?? "l-otro"} className={className} />;
}

export function Logo({ className }: { className?: string }) {
  return <img src="/logo.svg" alt="Mis gastos" draggable={false} className={className} />;
}
