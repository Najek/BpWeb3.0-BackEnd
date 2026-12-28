"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UniqueConstraintError = exports.AppError = void 0;
/**
 * Error con estado HTTP asociado. Cualquier AppError lanzado desde
 * servicios/controladores es capturado por el middleware global de errores.
 */
class AppError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.name = "AppError";
        this.status = status;
    }
}
exports.AppError = AppError;
/**
 * Error de negocio para violaciones de unicidad (cédula, correo, username).
 * El manejador global lo traduce a 409 con un mensaje genérico seguro:
 * no se revela cuál campo duplicó para no facilitar enumeraciones.
 */
class UniqueConstraintError extends AppError {
    constructor(campo) {
        super(409, `Ya existe un registro con ese ${campo}. Verifica la información e intenta de nuevo.`);
        this.name = "UniqueConstraintError";
    }
}
exports.UniqueConstraintError = UniqueConstraintError;
//# sourceMappingURL=errors.js.map