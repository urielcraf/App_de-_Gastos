/** Reduce la foto del ticket para subirla rápido (máx. 2000 px, JPEG). */
export async function comprimirImagen(file: File, maximo = 2000, calidad = 0.82): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, maximo / Math.max(bitmap.width, bitmap.height));
    const ancho = Math.round(bitmap.width * escala);
    const alto = Math.round(bitmap.height * escala);
    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", calidad));
    return blob ?? file;
  } catch {
    // formatos que el navegador no sabe abrir (p. ej. HEIC en Chrome): se sube tal cual
    return file;
  }
}
