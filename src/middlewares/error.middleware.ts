import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { AppError, UniqueConstraintError } from "../utils/errors";

/** 404 para rutas de API inexistentes (se monta bajo /api). */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ message: "Recurso no encontrado" });
}

/**
 * Manejador global de errores (Express 5 captura automáticamente
 * las promesas rechazadas de handlers async y las lleva aquí).
 * Nunca filtra detalles internos en un 500.
 */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message });
    return;
  }

  // Errores de multer (archivo demasiado grande, campo inesperado, etc.)
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ message: "La imagen supera el tamaño máximo permitido (10 MB)" });
      return;
    }
    res.status(400).json({ message: "Error al subir el archivo" });
    return;
  }

  // Red de seguridad: violación de unicidad de Prisma (P2002) que se colara
  // entre la verificación previa y el insert (condición de carrera).
  if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
    res.status(409).json({
      message: "Ya existe un registro con esos datos únicos. Verifique la información.",
    });
    return;
  }

  console.error("[ERROR NO CONTROLADO]", err);
  res.status(500).json({ message: "Error interno del servidor" });
}