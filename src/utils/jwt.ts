import jwt from "jsonwebtoken";
import { config } from "../config";

/**
 * El access token JWT lleva únicamente el id del usuario (`sub`).
 * Los permisos NO van en el token: se resuelven desde la base de datos
 * en cada request, así los cambios de permiso surten efecto de inmediato.
 */
export interface AccessTokenPayload {
  sub: number;
}

export function signAccessToken(userId: number): string {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    expiresIn: config.accessTokenTtlSeconds,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret);
  if (typeof decoded === "string" || typeof decoded.sub !== "number") {
    throw new jwt.JsonWebTokenError("Payload de token inválido");
  }
  return { sub: decoded.sub };
}