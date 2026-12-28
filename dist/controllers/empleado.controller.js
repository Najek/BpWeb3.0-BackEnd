"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEmpleados = getEmpleados;
exports.postEmpleado = postEmpleado;
exports.patchEmpleado = patchEmpleado;
exports.bajaEmpleado = bajaEmpleado;
exports.subirFotoEmpleado = subirFotoEmpleado;
const empleado_service_1 = require("../services/empleado.service");
const foto_service_1 = require("../services/foto.service");
const errors_1 = require("../utils/errors");
/** Valida y normaliza el parámetro :id de las rutas. */
function idDeReq(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw new errors_1.AppError(422, "Identificador de empleado inválido");
    }
    return id;
}
// Controlador para GET /api/empleados
async function getEmpleados(req, res) {
    const empleados = await (0, empleado_service_1.obtenerEmpleados)();
    res.json(empleados);
}
// Controlador para POST /api/empleados
async function postEmpleado(req, res) {
    const empleado = await (0, empleado_service_1.crearEmpleados)(req.body ?? {});
    res.status(201).json(empleado);
}
// Controlador para PATCH /api/empleados/:id
async function patchEmpleado(req, res) {
    const id = idDeReq(req);
    const empleado = await (0, empleado_service_1.actualizarEmpleado)(id, req.body ?? {});
    res.json(empleado);
}
// Controlador para DELETE /api/empleados/:id (baja laboral, no borrado físico)
async function bajaEmpleado(req, res) {
    const id = idDeReq(req);
    const resultado = await (0, empleado_service_1.darDeBajaEmpleado)(id);
    res.json({
        message: resultado.usuarioBloqueado
            ? "Empleado dado de baja y usuario de acceso bloqueado"
            : "Empleado dado de baja",
        usuarioBloqueado: resultado.usuarioBloqueado,
    });
}
// Controlador para POST /api/empleados/:id/foto (multipart, campo "foto")
async function subirFotoEmpleado(req, res) {
    const id = idDeReq(req);
    const file = req.file;
    if (!file) {
        throw new errors_1.AppError(422, "No se recibió ninguna imagen en el campo 'foto'");
    }
    const fotoUrl = await (0, foto_service_1.procesarYGuardarFoto)(file.buffer, file.mimetype);
    await (0, empleado_service_1.asignarFotoEmpleado)(id, fotoUrl);
    res.json({ fotoUrl });
}
//# sourceMappingURL=empleado.controller.js.map