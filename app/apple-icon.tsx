import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iPhone redondea las esquinas solo; aquí va el fondo completo.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#087a4e"/>
  <path d="M19 14.5a2.5 2.5 0 0 1 2.5-2.5h21a2.5 2.5 0 0 1 2.5 2.5V51l-3.25-2.6-3.25 2.6-3.25-2.6L32 51l-3.25-2.6-3.25 2.6-3.25-2.6L19 51z" fill="#ffffff"/>
  <path d="M37 22.6c-.9-1.6-2.8-2.6-5-2.6-2.8 0-4.8 1.5-4.8 3.6 0 4.9 9.8 2.6 9.8 7.6 0 2.2-2.1 3.8-5 3.8-2.3 0-4.3-1.1-5.1-2.8M32 17v3M32 35v3" fill="none" stroke="#087a4e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M25 43h14" stroke="#087a4e" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} width={180} height={180} alt="" />
    ),
    size,
  );
}
