"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listarUsuarios = listarUsuarios;
exports.crearUsuario = crearUsuario;
exports.actualizarUsuario = actualizarUsuario;
exports.cambiarEstadoUsuario = cambiarEstadoUsuario;
exports.listarPermisos = listarPermisos;
exports.asignarPermisosUsuario = asignarPermisosUsuario;
const client_1 = __importDefault(require("../prisma/client"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const errors_1 = require("../utils/errors");
const BCRYPT_ROUNDS = 10;
// Select reusable: todo lo que la API expone, sin passwordHash
const SELECT_USUARIO = {
    id: true,
    username: true,
    rol: true,
    activo: true,
    createdAt: true,
    empleado: { select: { id: true, nombres: true, apellidos: true, cedula: true } },
    permisos: { select: { permiso: { select: { nombre: true } } } },
};
// Convierte el resultado de Prisma (relaciones anidadas) a la forma plana de la API
function aFlat(u) {
    return {
        id: u.id,
        username: u.username,
        rol: u.rol,
        activo: u.activo,
        createdAt: u.createdAt,
        empleado: u.empleado,
        permisos: u.permisos.map((p) => p.permiso.nombre),
    };
}
/**
 * Lista usuarios: activos primero, luego alfabético por username.
 * (MySQL ordena BOOLEAN como 0/1, así que activo DESC pone los activos primero.)
 */
async function listarUsuarios() {
    const usuarios = await client_1.default.usuario.findMany({
        orderBy: [{ activo: "desc" }, { username: "asc" }],
        select: SELECT_USUARIO,
    });
    return usuarios.map(aFlat);
}
/**
 * Crea un usuario de acceso. Exige un empleado existente y sin usuario
 * (la relación es 1:1: Usuario.empleadoId es UNIQUE en la DB).
 */
async function crearUsuario(data) {
    const empleadoId = Number(data.empleadoId);
    const empleado = await client_1.default.empleado.findUnique({
        where: { id: empleadoId },
        select: { id: true },
    });
    if (!empleado)
        throw new errors_1.AppError(404, "Empleado no encontrado");
    const yaTieneUsuario = await client_1.default.usuario.findUnique({
        where: { empleadoId },
        select: { id: true },
    });
    if (yaTieneUsuario) {
        throw new errors_1.AppError(409, "Ese empleado ya tiene un usuario de acceso");
    }
    const username = String(data.username).trim();
    const usernameLibre = await client_1.default.usuario.findFirst({
        where: { username },
        select: { id: true },
    });
    if (usernameLibre)
        throw new errors_1.UniqueConstraintError("username");
    const passwordHash = await bcryptjs_1.default.hash(String(data.password), BCRYPT_ROUNDS);
    const rolBruto = data.rol;
    const rol = rolBruto === undefined || rolBruto === null || String(rolBruto).trim() === ""
        ? null
        : String(rolBruto).trim();
    const creado = await client_1.default.usuario.create({
        data: { username, passwordHash, rol, activo: true, empleadoId },
        select: SELECT_USUARIO,
    });
    return aFlat(creado);
}
/**
 * Edición parcial de un usuario. Semántica igual que empleados (PATCH):
 *  - Campo ausente → no se toca.
 *  - username presente → se actualiza (409 si pertenece a otro usuario).
 *  - password presente → se hashea y SE REVOCAN todas las sesiones del
 *    usuario (forced relogin; respuesta típica a un posible compromiso).
 *  - rol presente → null/"" lo limpia.
 * El campo activo NO se maneja aquí (PATCH /usuarios/:id/activo).
 */
async function actualizarUsuario(id, data) {
    const existente = await client_1.default.usuario.findUnique({
        where: { id },
        select: { id: true, username: true },
    });
    if (!existente)
        throw new errors_1.AppError(404, "Usuario no encontrado");
    const updateData = {};
    let cambioPassword = false;
    if ("username" in data) {
        const s = String(data.username ?? "").trim();
        if (s === "")
            throw new errors_1.AppError(422, "El username no puede quedar vacío");
        if (s.length < 4 || s.length > 50) {
            throw new errors_1.AppError(422, "El username debe tener entre 4 y 50 caracteres");
        }
        if (s !== existente.username) {
            const tomado = await client_1.default.usuario.findFirst({
                where: { username: s, id: { not: id } },
                select: { id: true },
            });
            if (tomado)
                throw new errors_1.UniqueConstraintError("username");
        }
        updateData.username = s;
    }
    if ("password" in data) {
        const p = data.password;
        if (typeof p !== "string" || p.length < 5 || p.length > 100) {
            throw new errors_1.AppError(422, "La contraseña debe tener entre 5 y 100 caracteres");
        }
        updateData.passwordHash = await bcryptjs_1.default.hash(p, BCRYPT_ROUNDS);
        cambioPassword = true;
    }
    if ("rol" in data) {
        const valor = data.rol;
        updateData.rol =
            valor === undefined || valor === null || String(valor).trim() === ""
                ? null
                : String(valor).trim();
    }
    if (Object.keys(updateData).length === 0) {
        // Nada que actualizar: devuelve el registro tal cual
        const actual = await client_1.default.usuario.findUnique({ where: { id }, select: SELECT_USUARIO });
        return aFlat(actual);
    }
    const actualizado = await client_1.default.usuario.update({
        where: { id },
        data: updateData,
        select: SELECT_USUARIO,
    });
    if (cambioPassword) {
        // Contraseña cambiada por un administrador: se revocan todas las sesiones
        // del usuario; deberá volver a iniciar sesión en todos sus dispositivos.
        await client_1.default.session.updateMany({
            where: { usuarioId: id },
            data: { status: "REVOCADA" },
        });
    }
    return aFlat(actualizado);
}
/**
 * Activa/desactiva un usuario. Desactivar revoca todas sus sesiones
 * (tokens existentes dejan de funcionar al instante). Reactivar solo
 * habilita el login; las sesiones revocadas quedan como histórico.
 * Idempotente. Devuelve si se revocaron sesiones.
 */
async function cambiarEstadoUsuario(id, activo) {
    return client_1.default.$transaction(async (tx) => {
        const usuario = await tx.usuario.findUnique({ where: { id }, select: { id: true } });
        if (!usuario)
            throw new errors_1.AppError(404, "Usuario no encontrado");
        await tx.usuario.update({ where: { id }, data: { activo } });
        if (!activo) {
            await tx.session.updateMany({
                where: { usuarioId: id },
                data: { status: "REVOCADA" },
            });
            return { sesionesRevocadas: true };
        }
        return { sesionesRevocadas: false };
    });
}
/** Catálogo completo de permisos (para UI dirigida por datos). */
async function listarPermisos() {
    return client_1.default.permiso.findMany({
        orderBy: [{ categoria: "asc" }, { nombre: "asc" }],
        select: { id: true, nombre: true, descripcion: true, categoria: true },
    });
}
/**
 * Reemplaza COMPLETO el conjunto de permisos de un usuario.
 * Valida que todos los nombres existan en el catálogo antes de tocar nada.
 */
async function asignarPermisosUsuario(id, nombres) {
    const usuario = await client_1.default.usuario.findUnique({ where: { id }, select: { id: true } });
    if (!usuario)
        throw new errors_1.AppError(404, "Usuario no encontrado");
    const unicos = [...new Set(nombres.map((n) => String(n).trim()).filter((n) => n !== ""))].sort();
    if (unicos.length > 0) {
        const encontrados = await client_1.default.permiso.findMany({
            where: { nombre: { in: unicos } },
            select: { id: true, nombre: true },
        });
        const porNombre = new Map(encontrados.map((p) => [p.nombre, p.id]));
        const faltantes = unicos.filter((n) => !porNombre.has(n));
        if (faltantes.length > 0) {
            throw new errors_1.AppError(422, `Permisos desconocidos en el catálogo: ${faltantes.join(", ")}`);
        }
        await client_1.default.$transaction(async (tx) => {
            await tx.permisoUsuario.deleteMany({ where: { usuarioId: id } });
            for (const nombre of unicos) {
                await tx.permisoUsuario.create({
                    data: { usuarioId: id, permisoId: porNombre.get(nombre) },
                });
            }
        });
    }
    else {
        await client_1.default.permisoUsuario.deleteMany({ where: { usuarioId: id } });
    }
    return unicos;
}
//# sourceMappingURL=usuario.service.js.map