import {
  BookOpen, Car, Coffee, Gift, Globe, House, MapPin, Package, PawPrint, Pill, Repeat, Shirt,
  ShoppingBasket, ShoppingCart, Store, Tag, Ticket, Utensils, Fuel, Wrench, Tent, Cross,
  type LucideIcon,
} from "lucide-react";
import type { TipoLugar } from "@/lib/tipos";

export const ICONOS_CATEGORIA: Record<string, LucideIcon> = {
  cart: ShoppingCart,
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  home: House,
  pill: Pill,
  ticket: Ticket,
  shirt: Shirt,
  repeat: Repeat,
  book: BookOpen,
  paw: PawPrint,
  gift: Gift,
  package: Package,
  tag: Tag,
};

export const ICONOS_ELEGIBLES = Object.keys(ICONOS_CATEGORIA);

export function IconoCategoria({ icono, className }: { icono?: string | null; className?: string }) {
  const C = (icono && ICONOS_CATEGORIA[icono]) || Tag;
  return <C className={className} aria-hidden strokeWidth={1.9} />;
}

const ICONOS_LUGAR: Record<TipoLugar, LucideIcon> = {
  super: ShoppingCart,
  tianguis: Tent,
  mercado: ShoppingBasket,
  tienda: Store,
  restaurante: Utensils,
  cafe: Coffee,
  farmacia: Cross,
  gasolinera: Fuel,
  en_linea: Globe,
  servicio: Wrench,
  otro: MapPin,
};

export function IconoLugar({ tipo, className }: { tipo: TipoLugar; className?: string }) {
  const C = ICONOS_LUGAR[tipo] ?? MapPin;
  return <C className={className} aria-hidden strokeWidth={1.9} />;
}
