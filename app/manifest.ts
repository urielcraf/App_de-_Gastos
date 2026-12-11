import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mis gastos",
    short_name: "Gastos",
    description: "Registra tus gastos con voz, texto o foto del ticket.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f3f2",
    theme_color: "#087a4e",
    lang: "es-MX",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
