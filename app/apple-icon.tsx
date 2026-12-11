import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // El iPhone redondea las esquinas solo: fondo completo, sin radio.
  const svg = readFileSync(join(process.cwd(), "public", "logo.svg"), "utf8").replace('rx="15"', 'rx="0"');
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} width={180} height={180} alt="" />
    ),
    size,
  );
}
