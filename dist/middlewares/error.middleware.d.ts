import type { Request, Response, NextFunction } from "express";
/** 404 para rutas de API inexistentes (se monta bajo /api). */
export declare function notFoundHandler(req: Request, res: Response): void;
/**
 * Manejador global de errores (Express 5 captura automáticamente
 * las promesas rechazadas de handlers async y las lleva aquí).
 * Nunca filtra detalles internos en un 500.
 */
export declare function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=error.middleware.d.ts.map