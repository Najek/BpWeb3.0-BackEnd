"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleValidation = handleValidation;
const express_validator_1 = require("express-validator");
/**
 * Convierte los errores de express-validator en una respuesta 422
 * con un formato consistente: { message, errors: [{ param, mensaje }] }.
 */
function handleValidation(req, res, next) {
    const errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        res.status(422).json({
            message: "Errores de validación",
            errors: errors.array().map((e) => ({
                param: e.path ?? null,
                mensaje: e.msg,
            })),
        });
        return;
    }
    next();
}
//# sourceMappingURL=validation.middleware.js.map