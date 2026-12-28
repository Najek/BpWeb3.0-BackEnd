"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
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
//# sourceMappingURL=errors.js.map