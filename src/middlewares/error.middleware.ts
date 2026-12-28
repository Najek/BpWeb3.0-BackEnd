import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";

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
  console.error("[ERROR NO CONTROLADO]", err);
  res.status(500).json({ message: "Error interno del servidor" });
}