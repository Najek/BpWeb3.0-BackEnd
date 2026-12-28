import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { AppError } from "../utils/errors";
import prisma from "../prisma/client";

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
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, "Token requerido");
    }

    const [scheme, token] = authHeader.split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new AppError(401, "Formato de token inválido");
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      const nombre = (err as Error).name;
      throw new AppError(401, nombre === "TokenExpiredError" ? "Token expirado" : "Token inválido");
    }

    if (typeof payload.sub !== "number") {
      throw new AppError(401, "Token inválido");
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: { permisos: { include: { permiso: true } } },
    });

    if (!usuario || !usuario.activo) {
      throw new AppError(401, "La cuenta ya no está habilitada");
    }

    (req as AuthRequest).user = {
      id: usuario.id,
      username: usuario.username,
      permisos: usuario.permisos.map((pu) => pu.permiso.nombre),
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Exige un permiso específico. Defensivo: tolera payloads sin lista de permisos.
 */
export function requirePermiso(permiso: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    if (!user || !Array.isArray(user.permisos) || !user.permisos.includes(permiso)) {
      res.status(403).json({ message: "Permiso denegado" });
      return;
    }
    next();
  };
}

/**
 * Exige CUALQUIERA de los permisos listados (basta con tener uno).
 * Útil para operaciones que pueden llegarse por vías distintas,
 * ej: subir la foto de un empleado se puede hacer al crear o al editar.
 */
export function requireAnyPermiso(...permisos: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    const tieneAlguno =
      !!user && Array.isArray(user.permisos) && permisos.some((p) => user.permisos.includes(p));
    if (!tieneAlguno) {
      res.status(403).json({ message: "Permiso denegado" });
      return;
    }
    next();
  };
}