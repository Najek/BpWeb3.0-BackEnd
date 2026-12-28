"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_middleware_1 = require("../auth.middleware");
const jwt_1 = require("../../utils/jwt");
const errors_1 = require("../../utils/errors");
const client_1 = __importDefault(require("../../prisma/client"));
afterEach(() => {
    jest.restoreAllMocks();
});
function fakeReq(headers = {}) {
    return { headers };
}
function fakeRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}
/** Extrae el AppError con el que next() fue llamado (requireAuth delega al manejador global). */
function errorDeNext(next) {
    expect(next).toHaveBeenCalledWith(expect.any(errors_1.AppError));
    return next.mock.calls[0][0];
}
describe("requireAuth", () => {
    it("rechaza requests sin header de autorización (401)", async () => {
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(fakeReq(), fakeRes(), next);
        expect(errorDeNext(next).status).toBe(401);
    });
    it("rechaza un formato de token inválido (401)", async () => {
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(fakeReq({ authorization: "TokenSinBearer" }), fakeRes(), next);
        expect(errorDeNext(next).status).toBe(401);
    });
    it("rechaza un token firmado con otro secreto (401)", async () => {
        const forjado = jsonwebtoken_1.default.sign({ sub: 1 }, "otro-secreto-completamente-diferente");
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(fakeReq({ authorization: `Bearer ${forjado}` }), fakeRes(), next);
        expect(errorDeNext(next).status).toBe(401);
    });
    it("acepta un token válido de un usuario activo y adjunta usuario + permisos", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({
            id: 1,
            username: "tester",
            activo: true,
            permisos: [{ permiso: { nombre: "ver_empleados" } }],
        });
        const token = (0, jwt_1.signAccessToken)(1);
        const req = fakeReq({ authorization: `Bearer ${token}` });
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(req, fakeRes(), next);
        expect(next).not.toHaveBeenCalledWith(expect.any(errors_1.AppError));
        expect(req.user).toEqual({
            id: 1,
            username: "tester",
            permisos: ["ver_empleados"],
        });
    });
    it("rechaza un token válido cuyo usuario fue desactivado (401)", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({
            id: 1,
            username: "tester",
            activo: false,
            permisos: [],
        });
        const token = (0, jwt_1.signAccessToken)(1);
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(fakeReq({ authorization: `Bearer ${token}` }), fakeRes(), next);
        expect(errorDeNext(next).status).toBe(401);
    });
    it("rechaza un token válido cuyo usuario ya no existe (401)", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue(null);
        const token = (0, jwt_1.signAccessToken)(1);
        const next = jest.fn();
        await (0, auth_middleware_1.requireAuth)(fakeReq({ authorization: `Bearer ${token}` }), fakeRes(), next);
        expect(errorDeNext(next).status).toBe(401);
    });
});
describe("requirePermiso", () => {
    it("responde 403 si no hay usuario en la request", () => {
        const res = fakeRes();
        const next = jest.fn();
        (0, auth_middleware_1.requirePermiso)("ver_empleados")({}, res, next);
        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
    it("responde 403 si el usuario no tiene el permiso", () => {
        const res = fakeRes();
        const next = jest.fn();
        const req = { user: { id: 1, username: "x", permisos: [] } };
        (0, auth_middleware_1.requirePermiso)("ver_empleados")(req, res, next);
        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
    it("permite el acceso si el usuario tiene el permiso", () => {
        const res = fakeRes();
        const next = jest.fn();
        const req = {
            user: { id: 1, username: "x", permisos: ["ver_empleados", "crear_empleados"] },
        };
        (0, auth_middleware_1.requirePermiso)("ver_empleados")(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
    });
});
describe("requireAnyPermiso", () => {
    it("responde 403 si no hay usuario en la request", () => {
        const res = fakeRes();
        const next = jest.fn();
        (0, auth_middleware_1.requireAnyPermiso)("crear_empleados", "editar_empleados")({}, res, next);
        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
    it("responde 403 si el usuario no tiene ninguno de los permisos", () => {
        const res = fakeRes();
        const next = jest.fn();
        const req = { user: { id: 1, username: "x", permisos: ["ver_empleados"] } };
        (0, auth_middleware_1.requireAnyPermiso)("crear_empleados", "editar_empleados")(req, res, next);
        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
    it("permite el acceso si el usuario tiene al menos uno de los permisos", () => {
        const res = fakeRes();
        const next = jest.fn();
        const req = { user: { id: 1, username: "x", permisos: ["editar_empleados"] } };
        (0, auth_middleware_1.requireAnyPermiso)("crear_empleados", "editar_empleados")(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
    });
});
//# sourceMappingURL=auth.middleware.test.js.map