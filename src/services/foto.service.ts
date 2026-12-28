import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import { newId } from "../utils/crypto";
import { AppError } from "../utils/errors";
import { config } from "../config";

/**
 * Procesamiento de fotos de empleados.
 *
 * Pipeline con sharp:
 *  1. .rotate()  → aplica la orientación EXIF antes de descartar metadatos
 *                   (así las fotos tomadas con celular no aparecen de lado).
 *  2. .resize()  → limita al lado máximo sin ampliar imágenes pequeñas.
 *  3. .webp()    → conversión + compresión con calidad 80. sharp NO conserva
 *                   los metadatos al re-codificar (GPS, cámara, etc. eliminados).
 *
 * El archivo se guarda con nombre UUID: nombres imposibles de adivinar,
 * sin caracteres peligrosos y sin colisiones.
 */

const MIMOS_PERMITIDOS = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const LADO_MAXIMO = 800;

/** Valida el archivo entrante y devuelve la URL relativa donde quedó guardado. */
export async function procesarYGuardarFoto(buffer: Buffer, mimetype: string): Promise<string> {
  if (!MIMOS_PERMITIDOS.has(mimetype)) {
    throw new AppError(422, "Formato de imagen no permitido. Use JPEG, PNG o WEBP.");
  }
  if (buffer.length === 0) {
    throw new AppError(422, "El archivo de imagen está vacío");
  }
  if (buffer.length > MAX_BYTES) {
    throw new AppError(413, "La imagen supera el tamaño máximo permitido (10 MB)");
  }

  const dir = config.empleadosFotosDir;
  await fs.mkdir(dir, { recursive: true });

  const filename = `${newId()}.webp`;
  await sharp(buffer)
    .rotate()
    .resize(LADO_MAXIMO, LADO_MAXIMO, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(dir, filename));

  return `/uploads/empleados/${filename}`;
}

/**
 * Elimina del disco una foto previa gestionada por el sistema.
 * Best-effort: si el archivo ya no existe, no es un error.
 */
export async function eliminarFotoLocal(fotoUrl: string | null | undefined): Promise<void> {
  if (!fotoUrl || !fotoUrl.startsWith("/uploads/empleados/")) return;

  const filename = path.basename(fotoUrl);
  // Salvaguarda: solo borra archivos con el nombre que nosotros generamos
  if (!/^[a-f0-9-]+\.webp$/.test(filename)) return;

  try {
    await fs.unlink(path.join(config.empleadosFotosDir, filename));
  } catch {
    // El archivo ya no existe: no hay nada que hacer
  }
}