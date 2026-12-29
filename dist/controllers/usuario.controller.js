"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsuarios = getUsuarios;
exports.postUsuario = postUsuario;
exports.patchUsuario = patchUsuario;
exports.patchEstadoUsuario = patchEstadoUsuario;
exports.deleteUsuario = deleteUsuario;
exports.getPermisos = getPermisos;
exports.putPermisosUsuario = putPermisosUsuario;
const usuario_service_1 = require("../services/usuario.service");
const errors_1 = require("../utils/errors");
/** Valida y normaliza el parámetro :id de las rutas. */
function idDeReq(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw new errors_1.AppError(422, "Identificador de usuario inválido");
    }
    return id;
}
// GET /api/usuarios — listado (activos primero, luego alfabético)
async function getUsuarios(req, res) {
    const usuarios = await (0, usuario_service_1.listarUsuarios)();
    res.json(usuarios);
}
// POST /api/usuarios — creación (exige empleado existente y sin usuario)
async function postUsuario(req, res) {
    const usuario = await (0, usuario_service_1.crearUsuario)(req.body ?? {});
    res.status(201).json(usuario);
}
// PATCH /api/usuarios/:id — edición parcial (username, password, rol)
async function patchUsuario(req, res) {
    const id = idDeReq(req);
    const usuario = await (0, usuario_service_1.actualizarUsuario)(id, req.body ?? {});
    res.json(usuario);
}
// PATCH /api/usuarios/:id/activo — activar/desactivar
async function patchEstadoUsuario(req, res) {
    const id = idDeReq(req);
    const body = req.body ?? {};
    if (typeof body.activo !== "boolean") {
        throw new errors_1.AppError(422, "El campo 'activo' es obligatorio (boolean)");
    }
    const resultado = await (0, usuario_service_1.cambiarEstadoUsuario)(id, body.activo);
    res.json({
        message: body.activo ? "Usuario reactivado" : "Usuario desactivado y sesiones revocadas",
        sesionesRevocadas: resultado.sesionesRevocadas,
    });
}
// DELETE /api/usuarios/:id — SOLO desactivación (por integridad referencial
// no existe borrado físico de usuarios). Equivale a PATCH activo=false.
async function deleteUsuario(req, res) {
    const id = idDeReq(req);
    const resultado = await (0, usuario_service_1.cambiarEstadoUsuario)(id, false);
    res.json({
        message: "Usuario desactivado (no se borró el registro, por integridad de datos)",
        sesionesRevocadas: resultado.sesionesRevocadas,
    });
}
// GET /api/permisos — catálogo de permisos (UI dirigida por datos)
async function getPermisos(req, res) {
    const permisos = await (0, usuario_service_1.listarPermisos)();
    res.json(permisos);
}
// PUT /api/usuarios/:id/permisos — reemplazo completo del conjunto
async function putPermisosUsuario(req, res) {
    const id = idDeReq(req);
    const nombres = Array.isArray(req.body?.permisos) ? req.body.permisos : [];
    const permisos = await (0, usuario_service_1.asignarPermisosUsuario)(id, nombres);
    res.json({ permisos });
}
//# sourceMappingURL=usuario.controller.js.map