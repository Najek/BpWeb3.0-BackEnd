"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadFoto = void 0;
const multer_1 = __importDefault(require("multer"));
const errors_1 = require("../utils/errors");
/**
 * Upload de fotos de empleados.
 * - Solo memoria (el procesamiento con sharp ocurre en el servicio).
 * - Límite duro de 10 MB y un solo archivo.
 * - El fileFilter rechaza MIME types que no sean imagen gestionable.
 */
exports.uploadFoto = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
        const permitidos = ["image/jpeg", "image/png", "image/webp"];
        if (permitidos.includes(file.mimetype)) {
            cb(null, true);
            return;
        }
        cb(new errors_1.AppError(422, "Formato de imagen no permitido. Use JPEG, PNG o WEBP."));
    },
}).single("foto");
//# sourceMappingURL=upload.middleware.js.map