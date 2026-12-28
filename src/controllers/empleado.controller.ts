import type { Request, Response } from "express";
import {
  obtenerEmpleados,
  crearEmpleados,
  actualizarEmpleado,
  darDeBajaEmpleado,
  asignarFotoEmpleado,
} from "../services/empleado.service";
import { procesarYGuardarFoto } from "../services/foto.service";
import { AppError } from "../utils/errors";

/** Valida y normaliza el parámetro :id de las rutas. */
function idDeReq(req: Request): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(422, "Identificador de empleado inválido");
  }
  return id;
}

// Controlador para GET /api/empleados
export async function getEmpleados(req: Request, res: Response): Promise<void> {
  const empleados = await obtenerEmpleados();
  res.json(empleados);
}

// Controlador para POST /api/empleados
export async function postEmpleado(req: Request, res: Response): Promise<void> {
  const empleado = await crearEmpleados(req.body ?? {});
  res.status(201).json(empleado);
}

// Controlador para PATCH /api/empleados/:id
export async function patchEmpleado(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const empleado = await actualizarEmpleado(id, req.body ?? {});
  res.json(empleado);
}

// Controlador para DELETE /api/empleados/:id (baja laboral, no borrado físico)
export async function bajaEmpleado(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const resultado = await darDeBajaEmpleado(id);
  res.json({
    message: resultado.usuarioBloqueado
      ? "Empleado dado de baja y usuario de acceso bloqueado"
      : "Empleado dado de baja",
    usuarioBloqueado: resultado.usuarioBloqueado,
  });
}

// Controlador para POST /api/empleados/:id/foto (multipart, campo "foto")
export async function subirFotoEmpleado(req: Request, res: Response): Promise<void> {
  const id = idDeReq(req);
  const file = req.file;
  if (!file) {
    throw new AppError(422, "No se recibió ninguna imagen en el campo 'foto'");
  }
  const fotoUrl = await procesarYGuardarFoto(file.buffer, file.mimetype);
  await asignarFotoEmpleado(id, fotoUrl);
  res.json({ fotoUrl });
}