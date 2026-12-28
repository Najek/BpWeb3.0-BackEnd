"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
require("dotenv/config");
const path_1 = __importDefault(require("path"));
/**
 * Configuración centralizada del backend.
 * Falla de forma inmediato (fail-fast) si falta una variable de entorno
 * obligatoria, en lugar de usar secretos débiles por defecto.
 */
function required(name) {
    const value = process.env[name];
    if (!value) {
        console.error(`[CONFIG] Falta la variable de entorno obligatoria: ${name}`);
        process.exit(1);
    }
    return value;
}
function optionalInt(name, defaultValue) {
    const raw = process.env[name];
    if (raw === undefined || raw === "")
        return defaultValue;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
        console.error(`[CONFIG] ${name} debe ser un entero positivo, se recibió: "${raw}"`);
        process.exit(1);
    }
    return parsed;
}
exports.config = {
    port: optionalInt("PORT", 4000),
    /** Raíz de archivos subidos (fotos de empleados, etc.). */
    uploadsDir: process.env.UPLOADS_DIR
        ? path_1.default.resolve(process.env.UPLOADS_DIR)
        : path_1.default.join(process.cwd(), "uploads"),
    /** Subcarpeta donde viven las fotos de empleados. */
    get empleadosFotosDir() {
        return path_1.default.join(exports.config.uploadsDir, "empleados");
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
};
//# sourceMappingURL=config.js.map