"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.empleadoCreateValidator = exports.empleadoUpdateValidator = void 0;
const express_validator_1 = require("express-validator");
/**
 * Campo opcional de texto para PATCH: si viene null/"" se acepta (el servicio
 * decide si es limpiable), si viene con valor se valida tipo y largo.
 */
function textoOpcional(campo, max) {
    return (0, express_validator_1.body)(campo)
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null)
            return true;
        if (typeof valor !== "string")
            return false;
        if (max !== undefined && valor.trim().length > max)
            return false;
        return true;
    });
}
/** Campo opcional de fecha (AAAA-MM-DD o null/""). */
function fechaOpcional(campo) {
    return (0, express_validator_1.body)(campo)
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null || valor === "")
            return true;
        return !Number.isNaN(new Date(String(valor)).getTime());
    });
}
/** Validación del cuerpo de PATCH /api/empleados/:id (todos opcionales). */
exports.empleadoUpdateValidator = [
    textoOpcional("nombres", 100),
    textoOpcional("apellidos", 100),
    textoOpcional("cedula", 20),
    textoOpcional("sangre", 10),
    (0, express_validator_1.body)("correo")
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null)
            return true;
        const s = String(valor).trim();
        if (s === "")
            return true; // el servicio rechaza limpiar campos requeridos
        return /.+@.+\..+/.test(s);
    }),
    textoOpcional("celular", 20),
    textoOpcional("direccion", 200),
    textoOpcional("cargo", 100),
    textoOpcional("contactoEmergencia", 100),
    textoOpcional("numeroEmergencia", 20),
    textoOpcional("eps", 100),
    textoOpcional("pensiones", 100),
    textoOpcional("cesantias", 100),
    textoOpcional("arl", 100),
    (0, express_validator_1.body)("salario")
        .optional({ nullable: true })
        .custom((valor) => {
        if (valor === undefined || valor === null || valor === "")
            return true;
        const n = Number(valor);
        return Number.isFinite(n) && n >= 0;
    }),
    fechaOpcional("nacimiento"),
    fechaOpcional("fechaIngreso"),
    fechaOpcional("fechaTermino"),
];
exports.empleadoCreateValidator = [
    (0, express_validator_1.body)("nombres")
        .isString().withMessage("Los nombres son obligatorios")
        .trim()
        .notEmpty().withMessage("Los nombres son obligatorios")
        .isLength({ min: 2, max: 100 }).withMessage("Los nombres deben tener entre 2 y 100 caracteres"),
    (0, express_validator_1.body)("apellidos")
        .isString().withMessage("Los apellidos son obligatorios")
        .trim()
        .notEmpty().withMessage("Los apellidos son obligatorios")
        .isLength({ min: 2, max: 100 }).withMessage("Los apellidos deben tener entre 2 y 100 caracteres"),
    (0, express_validator_1.body)("cedula")
        .isString().withMessage("La cédula es obligatoria")
        .trim()
        .notEmpty().withMessage("La cédula es obligatoria")
        .isLength({ min: 5, max: 20 }).withMessage("Cédula inválida"),
    (0, express_validator_1.body)("sangre")
        .isString().withMessage("El grupo sanguíneo es obligatorio")
        .trim()
        .notEmpty().withMessage("El grupo sanguíneo es obligatorio")
        .isLength({ max: 10 }).withMessage("Grupo sanguíneo inválido"),
    (0, express_validator_1.body)("correo")
        .isString().withMessage("El correo es obligatorio")
        .trim()
        .notEmpty().withMessage("El correo es obligatorio")
        .isEmail().withMessage("Correo inválido")
        .isLength({ max: 150 }).withMessage("Correo demasiado largo"),
];
//# sourceMappingURL=empleado.validators.js.map