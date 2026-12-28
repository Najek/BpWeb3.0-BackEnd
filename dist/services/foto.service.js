"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.procesarYGuardarFoto = procesarYGuardarFoto;
exports.eliminarFotoLocal = eliminarFotoLocal;
const sharp_1 = __importDefault(require("sharp"));
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const crypto_1 = require("../utils/crypto");
const errors_1 = require("../utils/errors");
const config_1 = require("../config");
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
async function procesarYGuardarFoto(buffer, mimetype) {
    if (!MIMOS_PERMITIDOS.has(mimetype)) {
        throw new errors_1.AppError(422, "Formato de imagen no permitido. Use JPEG, PNG o WEBP.");
    }
    if (buffer.length === 0) {
        throw new errors_1.AppError(422, "El archivo de imagen está vacío");
    }
    if (buffer.length > MAX_BYTES) {
        throw new errors_1.AppError(413, "La imagen supera el tamaño máximo permitido (10 MB)");
    }
    const dir = config_1.config.empleadosFotosDir;
    await promises_1.default.mkdir(dir, { recursive: true });
    const filename = `${(0, crypto_1.newId)()}.webp`;
    await (0, sharp_1.default)(buffer)
        .rotate()
        .resize(LADO_MAXIMO, LADO_MAXIMO, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(path_1.default.join(dir, filename));
    return `/uploads/empleados/${filename}`;
}
/**
 * Elimina del disco una foto previa gestionada por el sistema.
 * Best-effort: si el archivo ya no existe, no es un error.
 */
async function eliminarFotoLocal(fotoUrl) {
    if (!fotoUrl || !fotoUrl.startsWith("/uploads/empleados/"))
        return;
    const filename = path_1.default.basename(fotoUrl);
    // Salvaguarda: solo borra archivos con el nombre que nosotros generamos
    if (!/^[a-f0-9-]+\.webp$/.test(filename))
        return;
    try {
        await promises_1.default.unlink(path_1.default.join(config_1.config.empleadosFotosDir, filename));
    }
    catch {
        // El archivo ya no existe: no hay nada que hacer
    }
}
//# sourceMappingURL=foto.service.js.map