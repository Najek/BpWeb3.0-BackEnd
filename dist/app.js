"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const config_1 = require("./config");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const empleado_routes_1 = __importDefault(require("./routes/empleado.routes"));
const usuario_routes_1 = __importDefault(require("./routes/usuario.routes"));
const error_middleware_1 = require("./middlewares/error.middleware");
const app = (0, express_1.default)();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((0, cors_1.default)({
    origin: config_1.config.corsOrigins,
    credentials: true,
    allowedHeaders: ["Authorization", "Content-Type", "X-Plataforma"],
}));
app.use(express_1.default.json());
// Archivos subidos (fotos de empleados). Sirve estáticamente con caché;
// los nombres de archivo son UUID, imposibles de adivinar.
app.use("/uploads", express_1.default.static(config_1.config.uploadsDir, { maxAge: "7d", index: false }));
app.use("/api", auth_routes_1.default);
app.use("/api", empleado_routes_1.default);
app.use("/api", usuario_routes_1.default);
// 404 de API y manejador global de errores (siempre al final)
app.use("/api", error_middleware_1.notFoundHandler);
app.use(error_middleware_1.errorHandler);
app.listen(config_1.config.port, () => console.log(`Servidor en puerto ${config_1.config.port}`));
//# sourceMappingURL=app.js.map