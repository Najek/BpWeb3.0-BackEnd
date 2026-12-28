import prisma from "../prisma/client";
import bcrypt from "bcryptjs";
import { config } from "../config";
import { AppError } from "../utils/errors";
import { newToken, newId, sha256 } from "../utils/crypto";

// Estados posibles de una sesión (fila de la tabla Session)
const SESION_ACTIVA = "ACTIVA";
const SESION_ROTADA = "ROTADA"; // se usó para obtener una nueva; queda como registro histórico
const SESION_REVOCADA = "REVOCADA"; // cerrada por logout, expiración o detección de reuso

export interface MetaSesion {
  userAgent?: string | null;
  ip?: string | null;
  plataforma?: string | null;
}

/** Autentica credenciales y devuelve el usuario con sus permisos (nombres). */
export async function authenticateUser(username: string, password: string) {
  const user = await prisma.usuario.findUnique({
    where: { username },
    include: {
      permisos: { include: { permiso: true } },
      empleado: true,
    },
  });

  if (!user || !user.activo) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  const permisos = user.permisos.map((p) => p.permiso.nombre);

  return {
    id: user.id,
    username: user.username,
    permisos,
    empleado: user.empleado,
  };
}

function fechaExpiracion(): Date {
  return new Date(Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
}

/**
 * Crea una nueva familia de sesiones y devuelve el refresh token en claro
 * (el único momento en que existe; en la DB solo se guarda su hash).
 */
export async function crearSesion(usuarioId: number, meta: MetaSesion): Promise<string> {
  const refreshToken = newToken();

  await prisma.session.create({
    data: {
      id: newId(),
      usuarioId,
      refreshTokenHash: sha256(refreshToken),
      jti: newId(),
      familyId: newId(),
      status: SESION_ACTIVA,
      plataforma: meta.plataforma ?? null,
      userAgent: meta.userAgent ?? null,
      ip: meta.ip ?? null,
      expiresAt: fechaExpiracion(),
      lastUsedAt: new Date(),
    },
  });

  return refreshToken;
}

/**
 * Rota un refresh token: la fila presentada pasa a ROTADA y se crea una nueva
 * con el mismo familyId. Si se presenta un token ya ROTADO, se asume robo y
 * se revoca TODA la familia (detección de reuso).
 */
export async function rotarSesion(
  refreshToken: string,
  meta: MetaSesion
): Promise<{ usuarioId: number; refreshToken: string }> {
  const hash = sha256(refreshToken);
  const sesion = await prisma.session.findUnique({
    where: { refreshTokenHash: hash },
  });

  if (!sesion) {
    throw new AppError(401, "Sesión inválida");
  }

  if (sesion.status === SESION_REVOCADA) {
    throw new AppError(401, "Sesión revocada");
  }

  if (sesion.status === SESION_ROTADA) {
    // Reuso de un token ya rotado: posible robo → revocar toda la familia.
    await prisma.session.updateMany({
      where: { familyId: sesion.familyId },
      data: { status: SESION_REVOCADA },
    });
    throw new AppError(401, "Sesión comprometida: se cerró la sesión en todos los dispositivos");
  }

  if (sesion.expiresAt.getTime() < Date.now()) {
    await prisma.session.update({
      where: { id: sesion.id },
      data: { status: SESION_REVOCADA },
    });
    throw new AppError(401, "Sesión expirada");
  }

  const nuevoRefreshToken = newToken();

  await prisma.$transaction([
    prisma.session.update({
      where: { id: sesion.id },
      data: { status: SESION_ROTADA, lastUsedAt: new Date() },
    }),
    prisma.session.create({
      data: {
        id: newId(),
        usuarioId: sesion.usuarioId,
        refreshTokenHash: sha256(nuevoRefreshToken),
        jti: newId(),
        familyId: sesion.familyId,
        status: SESION_ACTIVA,
        plataforma: meta.plataforma ?? sesion.plataforma,
        userAgent: meta.userAgent ?? sesion.userAgent,
        ip: meta.ip ?? sesion.ip,
        expiresAt: fechaExpiracion(),
        lastUsedAt: new Date(),
      },
    }),
  ]);

  return { usuarioId: sesion.usuarioId, refreshToken: nuevoRefreshToken };
}

/** Revoca todas las sesiones de la familia del refresh token dado (logout). */
export async function revocarFamilia(refreshToken: string): Promise<void> {
  const hash = sha256(refreshToken);
  const sesion = await prisma.session.findUnique({
    where: { refreshTokenHash: hash },
  });
  if (!sesion) return; // No se filtra información: se responde igual, sin efecto.

  await prisma.session.updateMany({
    where: { familyId: sesion.familyId },
    data: { status: SESION_REVOCADA },
  });
}

/** Perfil completo del usuario autenticado (sin passwordHash) para GET /api/auth/me */
export async function obtenerPerfilUsuario(usuarioId: number) {
  return prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: {
      id: true,
      username: true,
      activo: true,
      createdAt: true,
      empleado: true,
      permisos: {
        select: { permiso: { select: { nombre: true, descripcion: true } } },
      },
    },
  });
}