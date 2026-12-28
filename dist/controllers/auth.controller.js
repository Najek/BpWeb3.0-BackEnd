"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
exports.me = me;
const auth_service_1 = require("../services/auth.service");
const jwt_1 = require("../utils/jwt");
const errors_1 = require("../utils/errors");
/** Extrae metadatos de la request para registrarlos en la sesión. */
function metaDeReq(req) {
    const userAgent = req.headers["user-agent"];
    const plataforma = req.headers["x-plataforma"];
    return {
        userAgent: typeof userAgent === "string" ? userAgent : null,
        ip: req.ip ?? null,
        plataforma: typeof plataforma === "string" ? plataforma : "web",
    };
}
/** POST /api/auth/login */
async function login(req, res) {
    const { username, password } = req.body ?? {};
    const user = await (0, auth_service_1.authenticateUser)(username, password);
    if (!user) {
        throw new errors_1.AppError(401, "Credenciales inválidas");
    }
    const refreshToken = await (0, auth_service_1.crearSesion)(user.id, metaDeReq(req));
    const accessToken = (0, jwt_1.signAccessToken)(user.id);
    res.json({
        accessToken,
        refreshToken,
        user: { id: user.id, username: user.username, permisos: user.permisos },
    });
}
/** POST /api/auth/refresh — rota el refresh token y emite un access token nuevo. */
async function refresh(req, res) {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken !== "string" || refreshToken.length === 0) {
        throw new errors_1.AppError(401, "Refresh token requerido");
    }
    const { usuarioId, refreshToken: nuevo } = await (0, auth_service_1.rotarSesion)(refreshToken, metaDeReq(req));
    res.json({ accessToken: (0, jwt_1.signAccessToken)(usuarioId), refreshToken: nuevo });
}
/** POST /api/auth/logout — revoca la familia de sesiones del refresh token dado. */
async function logout(req, res) {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken === "string" && refreshToken.length > 0) {
        await (0, auth_service_1.revocarFamilia)(refreshToken);
    }
    res.status(204).send();
}
/** GET /api/auth/me — perfil del usuario autenticado con sus permisos. */
async function me(req, res) {
    const authReq = req;
    if (!authReq.user) {
        throw new errors_1.AppError(401, "Token requerido");
    }
    const perfil = await (0, auth_service_1.obtenerPerfilUsuario)(authReq.user.id);
    if (!perfil) {
        throw new errors_1.AppError(404, "Usuario no encontrado");
    }
    res.json({
        id: perfil.id,
        username: perfil.username,
        activo: perfil.activo,
        empleado: perfil.empleado,
        permisos: perfil.permisos.map((p) => p.permiso.nombre),
    });
}
//# sourceMappingURL=auth.controller.js.map