"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateUser = authenticateUser;
exports.crearSesion = crearSesion;
exports.rotarSesion = rotarSesion;
exports.revocarFamilia = revocarFamilia;
exports.obtenerPerfilUsuario = obtenerPerfilUsuario;
const client_1 = __importDefault(require("../prisma/client"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const config_1 = require("../config");
const errors_1 = require("../utils/errors");
const crypto_1 = require("../utils/crypto");
// Estados posibles de una sesión (fila de la tabla Session)
const SESION_ACTIVA = "ACTIVA";
const SESION_ROTADA = "ROTADA"; // se usó para obtener una nueva; queda como registro histórico
const SESION_REVOCADA = "REVOCADA"; // cerrada por logout, expiración o detección de reuso
/** Autentica credenciales y devuelve el usuario con sus permisos (nombres). */
async function authenticateUser(username, password) {
    const user = await client_1.default.usuario.findUnique({
        where: { username },
        include: {
            permisos: { include: { permiso: true } },
            empleado: true,
        },
    });
    if (!user || !user.activo)
        return null;
    const valid = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!valid)
        return null;
    const permisos = user.permisos.map((p) => p.permiso.nombre);
    return {
        id: user.id,
        username: user.username,
        permisos,
        empleado: user.empleado,
    };
}
function fechaExpiracion() {
    return new Date(Date.now() + config_1.config.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
}
/**
 * Crea una nueva familia de sesiones y devuelve el refresh token en claro
 * (el único momento en que existe; en la DB solo se guarda su hash).
 */
async function crearSesion(usuarioId, meta) {
    const refreshToken = (0, crypto_1.newToken)();
    await client_1.default.session.create({
        data: {
            id: (0, crypto_1.newId)(),
            usuarioId,
            refreshTokenHash: (0, crypto_1.sha256)(refreshToken),
            jti: (0, crypto_1.newId)(),
            familyId: (0, crypto_1.newId)(),
            status: SESION_ACTIVA,
            plataforma: meta.plataforma ?? null,
            userAgent: meta.userAgent ?? null,
            ip: meta.ip ?? null,
            expiresAt: fechaExpiracion(),
            lastUsedAt: new Date(),
        },
    });
    return refreshToken;
}
/**
 * Rota un refresh token: la fila presentada pasa a ROTADA y se crea una nueva
 * con el mismo familyId. Si se presenta un token ya ROTADO, se asume robo y
 * se revoca TODA la familia (detección de reuso).
 */
async function rotarSesion(refreshToken, meta) {
    const hash = (0, crypto_1.sha256)(refreshToken);
    const sesion = await client_1.default.session.findUnique({
        where: { refreshTokenHash: hash },
    });
    if (!sesion) {
        throw new errors_1.AppError(401, "Sesión inválida");
    }
    if (sesion.status === SESION_REVOCADA) {
        throw new errors_1.AppError(401, "Sesión revocada");
    }
    if (sesion.status === SESION_ROTADA) {
        // Reuso de un token ya rotado: posible robo → revocar toda la familia.
        await client_1.default.session.updateMany({
            where: { familyId: sesion.familyId },
            data: { status: SESION_REVOCADA },
        });
        throw new errors_1.AppError(401, "Sesión comprometida: se cerró la sesión en todos los dispositivos");
    }
    if (sesion.expiresAt.getTime() < Date.now()) {
        await client_1.default.session.update({
            where: { id: sesion.id },
            data: { status: SESION_REVOCADA },
        });
        throw new errors_1.AppError(401, "Sesión expirada");
    }
    const nuevoRefreshToken = (0, crypto_1.newToken)();
    await client_1.default.$transaction([
        client_1.default.session.update({
            where: { id: sesion.id },
            data: { status: SESION_ROTADA, lastUsedAt: new Date() },
        }),
        client_1.default.session.create({
            data: {
                id: (0, crypto_1.newId)(),
                usuarioId: sesion.usuarioId,
                refreshTokenHash: (0, crypto_1.sha256)(nuevoRefreshToken),
                jti: (0, crypto_1.newId)(),
                familyId: sesion.familyId,
                status: SESION_ACTIVA,
                plataforma: meta.plataforma ?? sesion.plataforma,
                userAgent: meta.userAgent ?? sesion.userAgent,
                ip: meta.ip ?? sesion.ip,
                expiresAt: fechaExpiracion(),
                lastUsedAt: new Date(),
            },
        }),
    ]);
    return { usuarioId: sesion.usuarioId, refreshToken: nuevoRefreshToken };
}
/** Revoca todas las sesiones de la familia del refresh token dado (logout). */
async function revocarFamilia(refreshToken) {
    const hash = (0, crypto_1.sha256)(refreshToken);
    const sesion = await client_1.default.session.findUnique({
        where: { refreshTokenHash: hash },
    });
    if (!sesion)
        return; // No se filtra información: se responde igual, sin efecto.
    await client_1.default.session.updateMany({
        where: { familyId: sesion.familyId },
        data: { status: SESION_REVOCADA },
    });
}
/** Perfil completo del usuario autenticado (sin passwordHash) para GET /api/auth/me */
async function obtenerPerfilUsuario(usuarioId) {
    return client_1.default.usuario.findUnique({
        where: { id: usuarioId },
        select: {
            id: true,
            username: true,
            activo: true,
            createdAt: true,
            empleado: true,
            permisos: {
                select: { permiso: { select: { nombre: true, descripcion: true } } },
            },
        },
    });
}
//# sourceMappingURL=auth.service.js.map