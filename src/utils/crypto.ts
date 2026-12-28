import crypto from "crypto";

/** Genera un token aleatorio criptográficamente seguro (para refresh tokens). */
export function newToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

/** Genera un identificador único (UUID v4). */
export function newId(): string {
  return crypto.randomUUID();
}

/** Hash SHA-256 en hexadecimal. Se usa para guardar refresh tokens sin exponerlos. */
export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}