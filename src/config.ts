import "dotenv/config";
import path from "path";

/**
 * Configuración centralizada del backend.
 * Falla de forma inmediato (fail-fast) si falta una variable de entorno
 * obligatoria, en lugar de usar secretos débiles por defecto.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`[CONFIG] Falta la variable de entorno obligatoria: ${name}`);
    process.exit(1);
  }
  return value;
}

function optionalInt(name: string, defaultValue: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return defaultValue;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    console.error(`[CONFIG] ${name} debe ser un entero positivo, se recibió: "${raw}"`);
    process.exit(1);
  }
  return parsed;
}

export const config = {
  port: optionalInt("PORT", 4000),
  /** Raíz de archivos subidos (fotos de empleados, etc.). */
  uploadsDir: process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(process.cwd(), "uploads"),
  /** Subcarpeta donde viven las fotos de empleados. */
  get empleadosFotosDir(): string {
    return path.join(config.uploadsDir, "empleados");
  },
  jwtSecret: required("JWT_SECRET"),
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  accessTokenTtlSeconds: optionalInt("ACCESS_TOKEN_TTL_SECONDS", 900),
  refreshTokenTtlDays: optionalInt("REFRESH_TOKEN_TTL_DAYS", 14),
  loginRateLimitWindowMs: optionalInt("LOGIN_RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  loginRateLimitMax: optionalInt("LOGIN_RATE_LIMIT_MAX", 10),
} as const;