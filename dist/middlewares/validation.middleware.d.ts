import type { Request, Response, NextFunction } from "express";
/**
 * Convierte los errores de express-validator en una respuesta 422
 * con un formato consistente: { message, errors: [{ param, mensaje }] }.
 */
export declare function handleValidation(req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=validation.middleware.d.ts.map