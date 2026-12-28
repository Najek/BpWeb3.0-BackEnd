"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.obtenerEmpleados = obtenerEmpleados;
exports.crearEmpleados = crearEmpleados;
exports.actualizarEmpleado = actualizarEmpleado;
exports.darDeBajaEmpleado = darDeBajaEmpleado;
exports.asignarFotoEmpleado = asignarFotoEmpleado;
const client_1 = __importDefault(require("../prisma/client"));
const errors_1 = require("../utils/errors");
const foto_service_1 = require("./foto.service");
//Conversión de fecha de string a Date, si el valor es undefined/null/"" retorna null
const aFecha = (valor) => (valor ? new Date(valor) : null);
// Campos de texto editables vía PATCH
const CAMPOS_TEXTO = [
    "nombres", "apellidos", "cedula", "sangre", "correo", "celular",
    "direccion", "cargo", "contactoEmergencia", "numeroEmergencia",
    "eps", "pensiones", "cesantias", "arl",
];
// Campos obligatorios: no pueden quedar nulos/vacíos al editar
const CAMPOS_REQUERIDOS = new Set(["nombres", "apellidos", "cedula", "sangre", "correo"]);
// Campos de fecha editables vía PATCH
const CAMPOS_FECHA = ["nacimiento", "fechaIngreso", "fechaTermino"];
// Servicio para obtener los empleados registrados.
// Orden: activos primero (fechaTermino NULL — MySQL los pone primero con ASC),
// luego alfabético por nombres y apellidos. Los dados de baja quedan al final.
async function obtenerEmpleados() {
    return client_1.default.empleado.findMany({
        orderBy: [
            { fechaTermino: "asc" },
            { nombres: "asc" },
            { apellidos: "asc" },
        ],
    });
}
//Servicio para agregar un nuevo empleado
async function crearEmpleados(data) {
    //Validación de los campos UNIQUE (red de seguridad adicional: el manejador
    //global también traduce P2002 a 409 para condiciones de carrera)
    const existe = await client_1.default.empleado.findFirst({
        where: {
            OR: [
                { cedula: data.cedula },
                { correo: data.correo }
            ]
        }
    });
    if (existe)
        throw new errors_1.UniqueConstraintError("cedula o correo");
    return client_1.default.empleado.create({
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
async function actualizarEmpleado(id, data) {
    const existente = await client_1.default.empleado.findUnique({
        where: { id },
        select: { id: true, cedula: true, correo: true },
    });
    if (!existente)
        throw new errors_1.AppError(404, "Empleado no encontrado");
    const updateData = {};
    // Campos de texto
    for (const campo of CAMPOS_TEXTO) {
        if (!(campo in data))
            continue;
        const valor = data[campo];
        if (valor === null) {
            if (CAMPOS_REQUERIDOS.has(campo)) {
                throw new errors_1.AppError(422, `El campo ${campo} no puede quedar vacío`);
            }
            updateData[campo] = null;
            continue;
        }
        const s = String(valor).trim();
        if (s === "") {
            if (CAMPOS_REQUERIDOS.has(campo)) {
                throw new errors_1.AppError(422, `El campo ${campo} no puede quedar vacío`);
            }
            updateData[campo] = null;
            continue;
        }
        updateData[campo] = s;
    }
    // Campos de fecha
    for (const campo of CAMPOS_FECHA) {
        if (!(campo in data))
            continue;
        const valor = data[campo];
        if (valor === null || valor === "") {
            updateData[campo] = null;
            continue;
        }
        const d = new Date(String(valor));
        if (Number.isNaN(d.getTime())) {
            throw new errors_1.AppError(422, `Fecha inválida en el campo ${campo}`);
        }
        updateData[campo] = d;
    }
    // Salario
    if ("salario" in data) {
        const valor = data.salario;
        if (valor === null || valor === "") {
            updateData.salario = null;
        }
        else {
            const n = Number(valor);
            if (!Number.isFinite(n) || n < 0) {
                throw new errors_1.AppError(422, "Salario inválido: debe ser un número mayor o igual a 0");
            }
            updateData.salario = n;
        }
    }
    // Conflictos de unicidad (cédula / correo) contra el resto de empleados
    const nuevaCedula = updateData.cedula ?? existente.cedula;
    const nuevoCorreo = updateData.correo ?? existente.correo;
    if (nuevaCedula !== existente.cedula || nuevoCorreo !== existente.correo) {
        const conflicto = await client_1.default.empleado.findFirst({
            where: {
                OR: [{ cedula: nuevaCedula }, { correo: nuevoCorreo }],
                id: { not: id },
            },
            select: { id: true },
        });
        if (conflicto)
            throw new errors_1.UniqueConstraintError("cedula o correo");
    }
    if (Object.keys(updateData).length === 0) {
        // Nada que actualizar: devuelve el registro tal cual
        return client_1.default.empleado.findUnique({ where: { id } });
    }
    return client_1.default.empleado.update({ where: { id }, data: updateData });
}
/**
 * Baja laboral de un empleado (NO borra registros):
 *  1. Fija fechaTermino = ahora (si aún no tenía).
 *  2. Si tiene usuario de acceso asociado: lo desactiva y revoca todas sus sesiones.
 * Idempotente: aplicar la baja dos veces no tiene efectos secundarios.
 */
async function darDeBajaEmpleado(id) {
    return client_1.default.$transaction(async (tx) => {
        const empleado = await tx.empleado.findUnique({
            where: { id },
            include: { usuario: true },
        });
        if (!empleado)
            throw new errors_1.AppError(404, "Empleado no encontrado");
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
async function asignarFotoEmpleado(id, fotoUrl) {
    const empleado = await client_1.default.empleado.findUnique({
        where: { id },
        select: { fotoUrl: true },
    });
    if (!empleado)
        throw new errors_1.AppError(404, "Empleado no encontrado");
    await client_1.default.empleado.update({ where: { id }, data: { fotoUrl } });
    await (0, foto_service_1.eliminarFotoLocal)(empleado.fotoUrl);
}
//# sourceMappingURL=empleado.service.js.map