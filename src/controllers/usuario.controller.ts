import type { Request, Response } from "express";
import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  cambiarEstadoUsuario,
  listarPermisos,
  asignarPermisosUsuario,
} from "../services/usuario.service";
import { AppError } from "../utils/errors";

/** Valida y normaliza el parámetro :id de las rutas. */
function idDeReq(req: Request): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(422, "Identificador de usuario inválido");
  }
  return id;
}

// GET /api/usuarios — listado (activos primero, luego alfabético)
export async function getUsuarios(req: Request, res: Response): Promise<void> {
  const usuarios = await listarUsuarios();
  res.json(usuarios);
}

// POST /api/usuarios — creación (exige empleado existente y sin usuario)
export async function postUsuario(req: Request, res: Response): Promise<void> {
  const usuario = await crearUsuario(req.body ?? {});
  res.status(201).json(usuario);
}

// PATCH /api/usuarios/:id — edición parcial (username, password, rol)
export async function patchUsuario(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const usuario = await actualizarUsuario(id, req.body ?? {});
  res.json(usuario);
}

// PATCH /api/usuarios/:id/activo — activar/desactivar
export async function patchEstadoUsuario(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const body = req.body ?? {};
  if (typeof body.activo !== "boolean") {
    throw new AppError(422, "El campo 'activo' es obligatorio (boolean)");
  }
  const resultado = await cambiarEstadoUsuario(id, body.activo);
  res.json({
    message: body.activo ? "Usuario reactivado" : "Usuario desactivado y sesiones revocadas",
    sesionesRevocadas: resultado.sesionesRevocadas,
  });
}

// DELETE /api/usuarios/:id — SOLO desactivación (por integridad referencial
// no existe borrado físico de usuarios). Equivale a PATCH activo=false.
export async function deleteUsuario(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const resultado = await cambiarEstadoUsuario(id, false);
  res.json({
    message: "Usuario desactivado (no se borró el registro, por integridad de datos)",
    sesionesRevocadas: resultado.sesionesRevocadas,
  });
}

// GET /api/permisos — catálogo de permisos (UI dirigida por datos)
export async function getPermisos(req: Request, res: Response): Promise<void> {
  const permisos = await listarPermisos();
  res.json(permisos);
}

// PUT /api/usuarios/:id/permisos — reemplazo completo del conjunto
export async function putPermisosUsuario(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const nombres: string[] = Array.isArray(req.body?.permisos) ? req.body.permisos : [];
  const permisos = await asignarPermisosUsuario(id, nombres);
  res.json({ permisos });
}