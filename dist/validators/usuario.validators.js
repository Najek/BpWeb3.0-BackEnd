"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.permisosAsignarValidator = exports.usuarioUpdateValidator = exports.usuarioCreateValidator = void 0;
const express_validator_1 = require("express-validator");
/**
 * Validación de creación de usuario (POST /api/usuarios).
 * El empleado es obligatorio: todo usuario de acceso está vinculado 1:1
 * a un empleado (decisión de diseño; la DB lo impone con UNIQUE).
 */
exports.usuarioCreateValidator = [
    (0, express_validator_1.body)("username")
        .isString().withMessage("El usuario (username) es obligatorio")
        .trim()
        .notEmpty().withMessage("El usuario (username) es obligatorio")
        .isLength({ min: 4, max: 50 }).withMessage("El username debe tener entre 4 y 50 caracteres"),
    (0, express_validator_1.body)("password")
        .isString().withMessage("La contraseña es obligatoria")
        .notEmpty().withMessage("La contraseña es obligatoria")
        .isLength({ min: 5, max: 100 }).withMessage("La contraseña debe tener entre 5 y 100 caracteres"),
    (0, express_validator_1.body)("rol")
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null)
            return true;
        if (typeof valor !== "string")
            return false;
        return valor.trim().length <= 50;
    }),
    (0, express_validator_1.body)("empleadoId")
        .exists().withMessage("El empleado vinculado es obligatorio")
        .isInt({ min: 1 }).withMessage("El empleado vinculado es obligatorio"),
];
/**
 * Validación de edición parcial (PATCH /api/usuarios/:id).
 * - username: si viene presente, debe ser un texto no vacío de 4–50.
 * - password: si viene presente, debe tener 5–100 (no se permite "limpiarla").
 * - rol: acepta null/"" para limpiarlo.
 * El campo activo NO se toca aquí (ruta propia: PATCH /usuarios/:id/activo).
 */
exports.usuarioUpdateValidator = [
    (0, express_validator_1.body)("username")
        .optional()
        .custom((valor) => {
        if (valor === undefined)
            return true;
        if (typeof valor !== "string")
            return false;
        const s = valor.trim();
        return s.length >= 4 && s.length <= 50;
    }),
    (0, express_validator_1.body)("password")
        .optional()
        .custom((valor) => {
        if (valor === undefined)
            return true;
        if (typeof valor !== "string")
            return false;
        return valor.length >= 5 && valor.length <= 100;
    }),
    (0, express_validator_1.body)("rol")
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null)
            return true;
        if (typeof valor !== "string")
            return false;
        return valor.trim().length <= 50;
    }),
];
/** Validación de asignación completa de permisos (PUT /usuarios/:id/permisos). */
exports.permisosAsignarValidator = [
    (0, express_validator_1.body)("permisos")
        .exists().withMessage("Se requiere el arreglo 'permisos'")
        .isArray().withMessage("'permisos' debe ser un arreglo de nombres"),
    (0, express_validator_1.body)("permisos.*")
        .isString().withMessage("Cada permiso debe ser un nombre (string)")
        .trim()
        .notEmpty().withMessage("Cada permiso debe ser un nombre (string)")
        .isLength({ max: 100 }).withMessage("Nombre de permiso demasiado largo"),
];
//# sourceMappingURL=usuario.validators.js.map