"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshValidator = exports.loginValidator = void 0;
const express_validator_1 = require("express-validator");
/** Validación del cuerpo de POST /api/auth/login */
exports.loginValidator = [
    (0, express_validator_1.body)("username")
        .isString().withMessage("El usuario es obligatorio")
        .trim()
        .notEmpty().withMessage("El usuario es obligatorio")
        .isLength({ max: 100 }).withMessage("El usuario es demasiado largo"),
    (0, express_validator_1.body)("password")
        .isString().withMessage("La contraseña es obligatoria")
        .notEmpty().withMessage("La contraseña es obligatoria")
        .isLength({ max: 128 }).withMessage("La contraseña es demasiado larga"),
];
/** Validación del cuerpo de POST /api/auth/refresh */
exports.refreshValidator = [
    (0, express_validator_1.body)("refreshToken")
        .isString().withMessage("Refresh token requerido")
        .notEmpty().withMessage("Refresh token requerido"),
];
//# sourceMappingURL=auth.validators.js.map