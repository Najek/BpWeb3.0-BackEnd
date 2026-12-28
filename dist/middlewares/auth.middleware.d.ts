import type { Request, Response, NextFunction } from "express";
export interface UsuarioAuth {
    id: number;
    username: string;
    permisos: string[];
}
export interface AuthRequest extends Request {
    user?: UsuarioAuth;
}
/**
 * Verifica el Bearer token y resuelve usuario + permisos DESDE LA BASE DE DATOS
 * en cada request. así:
 *  - Un cambio de permiso surte efecto de inmediato (no queda "congelado" en el JWT).
 *  - Si el usuario se desactiva, sus tokens existentes dejan de funcionar al instante.
 */
export declare function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void>;
/**
 * Exige un permiso específico. Defensivo: tolera payloads sin lista de permisos.
 */
export declare function requirePermiso(permiso: string): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.middleware.d.ts.map