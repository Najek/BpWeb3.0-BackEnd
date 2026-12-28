import type { Request, Response } from "express";
import {
  authenticateUser,
  crearSesion,
  rotarSesion,
  revocarFamilia,
  obtenerPerfilUsuario,
  type MetaSesion,
} from "../services/auth.service";
import { signAccessToken } from "../utils/jwt";
import { AppError } from "../utils/errors";
import type { AuthRequest } from "../middlewares/auth.middleware";

/** Extrae metadatos de la request para registrarlos en la sesión. */
function metaDeReq(req: Request): MetaSesion {
  const userAgent = req.headers["user-agent"];
  const plataforma = req.headers["x-plataforma"];
  return {
    userAgent: typeof userAgent === "string" ? userAgent : null,
    ip: req.ip ?? null,
    plataforma: typeof plataforma === "string" ? plataforma : "web",
  };
}

/** POST /api/auth/login */
export async function login(req: Request, res: Response): Promise<void> {
  const { username, password } = req.body ?? {};

  const user = await authenticateUser(username, password);
  if (!user) {
    throw new AppError(401, "Credenciales inválidas");
  }

  const refreshToken = await crearSesion(user.id, metaDeReq(req));
  const accessToken = signAccessToken(user.id);

  res.json({
    accessToken,
    refreshToken,
    user: { id: user.id, username: user.username, permisos: user.permisos },
  });
}

/** POST /api/auth/refresh — rota el refresh token y emite un access token nuevo. */
export async function refresh(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body ?? {};

  if (typeof refreshToken !== "string" || refreshToken.length === 0) {
    throw new AppError(401, "Refresh token requerido");
  }

  const { usuarioId, refreshToken: nuevo } = await rotarSesion(refreshToken, metaDeReq(req));
  res.json({ accessToken: signAccessToken(usuarioId), refreshToken: nuevo });
}

/** POST /api/auth/logout — revoca la familia de sesiones del refresh token dado. */
export async function logout(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body ?? {};
  if (typeof refreshToken === "string" && refreshToken.length > 0) {
    await revocarFamilia(refreshToken);
  }
  res.status(204).send();
}

/** GET /api/auth/me — perfil del usuario autenticado con sus permisos. */
export async function me(req: Request, res: Response): Promise<void> {
  const authReq = req as AuthRequest;
  if (!authReq.user) {
    throw new AppError(401, "Token requerido");
  }

  const perfil = await obtenerPerfilUsuario(authReq.user.id);
  if (!perfil) {
    throw new AppError(404, "Usuario no encontrado");
  }

  res.json({
    id: perfil.id,
    username: perfil.username,
    activo: perfil.activo,
    empleado: perfil.empleado,
    permisos: perfil.permisos.map((p) => p.permiso.nombre),
  });
}