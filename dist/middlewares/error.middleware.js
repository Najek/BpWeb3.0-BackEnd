"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
const errors_1 = require("../utils/errors");
/** 404 para rutas de API inexistentes (se monta bajo /api). */
function notFoundHandler(req, res) {
    res.status(404).json({ message: "Recurso no encontrado" });
}
/**
 * Manejador global de errores (Express 5 captura automáticamente
 * las promesas rechazadas de handlers async y las lleva aquí).
 * Nunca filtra detalles internos en un 500.
 */
function errorHandler(err, req, res, next) {
    if (err instanceof errors_1.AppError) {
        res.status(err.status).json({ message: err.message });
        return;
    }
    console.error("[ERROR NO CONTROLADO]", err);
    res.status(500).json({ message: "Error interno del servidor" });
}
//# sourceMappingURL=error.middleware.js.map