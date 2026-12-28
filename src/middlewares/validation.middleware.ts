import type { Request, Response, NextFunction } from "express";
import { validationResult } from "express-validator";

/**
 * Convierte los errores de express-validator en una respuesta 422
 * con un formato consistente: { message, errors: [{ param, mensaje }] }.
 */
export function handleValidation(req: Request, res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({
      message: "Errores de validación",
      errors: errors.array().map((e) => ({
        param: (e as { path?: string }).path ?? null,
        mensaje: e.msg,
      })),
    });
    return;
  }
  next();
}