import prisma from "../prisma/client";
import { AppError, UniqueConstraintError } from "../utils/errors";
import { eliminarFotoLocal } from "./foto.service";

//Conversión de fecha de string a Date, si el valor es undefined/null/"" retorna null
const aFecha = (valor?: string | null) => (valor ? new Date(valor) : null);

// Campos de texto editables vía PATCH
const CAMPOS_TEXTO = [
  "nombres", "apellidos", "cedula", "sangre", "correo", "celular",
  "direccion", "cargo", "contactoEmergencia", "numeroEmergencia",
  "eps", "pensiones", "cesantias", "arl",
] as const;

// Campos obligatorios: no pueden quedar nulos/vacíos al editar
const CAMPOS_REQUERIDOS = new Set<string>(["nombres", "apellidos", "cedula", "sangre", "correo"]);

// Campos de fecha editables vía PATCH
const CAMPOS_FECHA = ["nacimiento", "fechaIngreso", "fechaTermino"] as const;

// Servicio para obtener los empleados registrados.
// Orden: activos primero (fechaTermino NULL — MySQL los pone primero con ASC),
// luego alfabético por nombres y apellidos. Los dados de baja quedan al final.
export async function obtenerEmpleados() {
  return prisma.empleado.findMany({
    orderBy: [
      { fechaTermino: "asc" },
      { nombres: "asc" },
      { apellidos: "asc" },
    ],
  });
}

//Servicio para agregar un nuevo empleado
export async function crearEmpleados(data: any) {
  //Validación de los campos UNIQUE (red de seguridad adicional: el manejador
  //global también traduce P2002 a 409 para condiciones de carrera)
  const existe = await prisma.empleado.findFirst({
    where: {
      OR: [
        { cedula: data.cedula },
        { correo: data.correo }
      ]
    }
  });
  if (existe) throw new UniqueConstraintError("cedula o correo");

  return prisma.empleado.create({
    data: {
      nombres: data.nombres,
      apellidos: data.apellidos,
      cedula: data.cedula,
      nacimiento: aFecha(data.nacimiento),
      sangre: data.sangre,
      correo: data.correo,
      celular: data.celular,
      direccion: data.direccion,
      cargo: data.cargo,
      contactoEmergencia: data.contactoEmergencia,
      numeroEmergencia: data.numeroEmergencia,
      eps: data.eps,
      pensiones: data.pensiones,
      arl: data.arl,
      salario: data.salario,
      fechaIngreso: aFecha(data.fechaIngreso),
      fechaTermino: aFecha(data.fechaTermino),
      fotoUrl: data.fotoUrl,
      cesantias: data.cesantias,
    }
  });
}

/**
 * Actualización parcial (PATCH). Semántica:
 *  - Campo ausente del body  → no se toca.
 *  - Campo presente con null/"" → se limpia (solo si no es obligatorio).
 *  - Campo presente con valor → se actualiza.
 */
export async function actualizarEmpleado(id: number, data: Record<string, unknown>) {
  const existente = await prisma.empleado.findUnique({
    where: { id },
    select: { id: true, cedula: true, correo: true },
  });
  if (!existente) throw new AppError(404, "Empleado no encontrado");

  const updateData: Record<string, unknown> = {};

  // Campos de texto
  for (const campo of CAMPOS_TEXTO) {
    if (!(campo in data)) continue;
    const valor = data[campo];
    if (valor === null) {
      if (CAMPOS_REQUERIDOS.has(campo)) {
        throw new AppError(422, `El campo ${campo} no puede quedar vacío`);
      }
      updateData[campo] = null;
      continue;
    }
    const s = String(valor).trim();
    if (s === "") {
      if (CAMPOS_REQUERIDOS.has(campo)) {
        throw new AppError(422, `El campo ${campo} no puede quedar vacío`);
      }
      updateData[campo] = null;
      continue;
    }
    updateData[campo] = s;
  }

  // Campos de fecha
  for (const campo of CAMPOS_FECHA) {
    if (!(campo in data)) continue;
    const valor = data[campo];
    if (valor === null || valor === "") {
      updateData[campo] = null;
      continue;
    }
    const d = new Date(String(valor));
    if (Number.isNaN(d.getTime())) {
      throw new AppError(422, `Fecha inválida en el campo ${campo}`);
    }
    updateData[campo] = d;
  }

  // Salario
  if ("salario" in data) {
    const valor = data.salario;
    if (valor === null || valor === "") {
      updateData.salario = null;
    } else {
      const n = Number(valor);
      if (!Number.isFinite(n) || n < 0) {
        throw new AppError(422, "Salario inválido: debe ser un número mayor o igual a 0");
      }
      updateData.salario = n;
    }
  }

  // Conflictos de unicidad (cédula / correo) contra el resto de empleados
  const nuevaCedula = (updateData.cedula as string | undefined) ?? existente.cedula;
  const nuevoCorreo = (updateData.correo as string | undefined) ?? existente.correo;
  if (nuevaCedula !== existente.cedula || nuevoCorreo !== existente.correo) {
    const conflicto = await prisma.empleado.findFirst({
      where: {
        OR: [{ cedula: nuevaCedula }, { correo: nuevoCorreo }],
        id: { not: id },
      },
      select: { id: true },
    });
    if (conflicto) throw new UniqueConstraintError("cedula o correo");
  }

  if (Object.keys(updateData).length === 0) {
    // Nada que actualizar: devuelve el registro tal cual
    return prisma.empleado.findUnique({ where: { id } });
  }

  return prisma.empleado.update({ where: { id }, data: updateData as any });
}

/**
 * Baja laboral de un empleado (NO borra registros):
 *  1. Fija fechaTermino = ahora (si aún no tenía).
 *  2. Si tiene usuario de acceso asociado: lo desactiva y revoca todas sus sesiones.
 * Idempotente: aplicar la baja dos veces no tiene efectos secundarios.
 */
export async function darDeBajaEmpleado(id: number): Promise<{ usuarioBloqueado: boolean }> {
  return prisma.$transaction(async (tx) => {
    const empleado = await tx.empleado.findUnique({
      where: { id },
      include: { usuario: true },
    });
    if (!empleado) throw new AppError(404, "Empleado no encontrado");

    if (!empleado.fechaTermino) {
      await tx.empleado.update({
        where: { id },
        data: { fechaTermino: new Date() },
      });
    }

    if (empleado.usuario) {
      await tx.usuario.update({
        where: { id: empleado.usuario.id },
        data: { activo: false },
      });
      await tx.session.updateMany({
        where: { usuarioId: empleado.usuario.id },
        data: { status: "REVOCADA" },
      });
      return { usuarioBloqueado: true };
    }

    return { usuarioBloqueado: false };
  });
}

/**
 * Asigna una nueva foto a un empleado y elimina del disco la anterior
 * (best-effort). La foto ya fue procesada y guardada por foto.service.
 */
export async function asignarFotoEmpleado(id: number, fotoUrl: string): Promise<void> {
  const empleado = await prisma.empleado.findUnique({
    where: { id },
    select: { fotoUrl: true },
  });
  if (!empleado) throw new AppError(404, "Empleado no encontrado");

  await prisma.empleado.update({ where: { id }, data: { fotoUrl } });
  await eliminarFotoLocal(empleado.fotoUrl);
}