import multer from "multer";
import { AppError } from "../utils/errors";

/**
 * Upload de fotos de empleados.
 * - Solo memoria (el procesamiento con sharp ocurre en el servicio).
 * - Límite duro de 10 MB y un solo archivo.
 * - El fileFilter rechaza MIME types que no sean imagen gestionable.
 */
export const uploadFoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const permitidos = ["image/jpeg", "image/png", "image/webp"];
    if (permitidos.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new AppError(422, "Formato de imagen no permitido. Use JPEG, PNG o WEBP."));
  },
}).single("foto");