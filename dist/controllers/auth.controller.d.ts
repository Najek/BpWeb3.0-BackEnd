import type { Request, Response } from "express";
/** POST /api/auth/login */
export declare function login(req: Request, res: Response): Promise<void>;
/** POST /api/auth/refresh — rota el refresh token y emite un access token nuevo. */
export declare function refresh(req: Request, res: Response): Promise<void>;
/** POST /api/auth/logout — revoca la familia de sesiones del refresh token dado. */
export declare function logout(req: Request, res: Response): Promise<void>;
/** GET /api/auth/me — perfil del usuario autenticado con sus permisos. */
export declare function me(req: Request, res: Response): Promise<void>;
//# sourceMappingURL=auth.controller.d.ts.map