"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requirePermiso = requirePermiso;
exports.requireAnyPermiso = requireAnyPermiso;
const jwt_1 = require("../utils/jwt");
const errors_1 = require("../utils/errors");
const client_1 = __importDefault(require("../prisma/client"));
/**
 * Verifica el Bearer token y resuelve usuario + permisos DESDE LA BASE DE DATOS
 * en cada request. así:
 *  - Un cambio de permiso surte efecto de inmediato (no queda "congelado" en el JWT).
 *  - Si el usuario se desactiva, sus tokens existentes dejan de funcionar al instante.
 */
async function requireAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            throw new errors_1.AppError(401, "Token requerido");
        }
        const [scheme, token] = authHeader.split(" ");
        if (scheme !== "Bearer" || !token) {
            throw new errors_1.AppError(401, "Formato de token inválido");
        }
        let payload;
        try {
            payload = (0, jwt_1.verifyAccessToken)(token);
        }
        catch (err) {
            const nombre = err.name;
            throw new errors_1.AppError(401, nombre === "TokenExpiredError" ? "Token expirado" : "Token inválido");
        }
        if (typeof payload.sub !== "number") {
            throw new errors_1.AppError(401, "Token inválido");
        }
        const usuario = await client_1.default.usuario.findUnique({
            where: { id: payload.sub },
            include: { permisos: { include: { permiso: true } } },
        });
        if (!usuario || !usuario.activo) {
            throw new errors_1.AppError(401, "La cuenta ya no está habilitada");
        }
        req.user = {
            id: usuario.id,
            username: usuario.username,
            permisos: usuario.permisos.map((pu) => pu.permiso.nombre),
        };
        next();
    }
    catch (err) {
        next(err);
    }
}
/**
 * Exige un permiso específico. Defensivo: tolera payloads sin lista de permisos.
 */
function requirePermiso(permiso) {
    return (req, res, next) => {
        const user = req.user;
        if (!user || !Array.isArray(user.permisos) || !user.permisos.includes(permiso)) {
            res.status(403).json({ message: "Permiso denegado" });
            return;
        }
        next();
    };
}
/**
 * Exige CUALQUIERA de los permisos listados (basta con tener uno).
 * Útil para operaciones que pueden llegarse por vías distintas,
 * ej: subir la foto de un empleado se puede hacer al crear o al editar.
 */
function requireAnyPermiso(...permisos) {
    return (req, res, next) => {
        const user = req.user;
        const tieneAlguno = !!user && Array.isArray(user.permisos) && permisos.some((p) => user.permisos.includes(p));
        if (!tieneAlguno) {
            res.status(403).json({ message: "Permiso denegado" });
            return;
        }
        next();
    };
}
//# sourceMappingURL=auth.middleware.js.map