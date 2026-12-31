"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = __importDefault(require("../../prisma/client"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const usuario_service_1 = require("../usuario.service");
afterEach(() => {
    jest.restoreAllMocks();
});
describe("crearUsuario", () => {
    it("lanza 404 si el empleado vinculado no existe", async () => {
        jest.spyOn(client_1.default.empleado, "findUnique").mockResolvedValue(null);
        await expect((0, usuario_service_1.crearUsuario)({ username: "nuevo", password: "12345", empleadoId: 999 })).rejects.toThrow("Empleado no encontrado");
    });
    it("lanza 409 si el empleado ya tiene un usuario de acceso", async () => {
        jest.spyOn(client_1.default.empleado, "findUnique").mockResolvedValue({ id: 1 });
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 10 });
        await expect((0, usuario_service_1.crearUsuario)({ username: "nuevo", password: "12345", empleadoId: 1 })).rejects.toThrow("ya tiene un usuario de acceso");
    });
    it("lanza 409 si el username ya está en uso", async () => {
        jest.spyOn(client_1.default.empleado, "findUnique").mockResolvedValue({ id: 1 });
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue(null);
        jest.spyOn(client_1.default.usuario, "findFirst").mockResolvedValue({ id: 5 });
        await expect((0, usuario_service_1.crearUsuario)({ username: " Connor2431 ", password: "12345", empleadoId: 1 })).rejects.toThrow(/Ya existe un registro/i);
    });
    it("crea el usuario con la contraseña hasheada (bcrypt) y el rol normalizado", async () => {
        jest.spyOn(client_1.default.empleado, "findUnique").mockResolvedValue({ id: 1 });
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue(null);
        jest.spyOn(client_1.default.usuario, "findFirst").mockResolvedValue(null);
        const createSpy = jest.spyOn(client_1.default.usuario, "create").mockResolvedValue({
            id: 2,
            username: "nuevo",
            rol: "Admin",
            activo: true,
            createdAt: new Date(),
            empleado: { id: 1, nombres: "Ana", apellidos: "García", cedula: "123" },
            permisos: [],
        });
        const r = await (0, usuario_service_1.crearUsuario)({
            username: "  nuevo  ",
            password: "secreto123",
            rol: "  Admin  ",
            empleadoId: 1,
        });
        expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({
            data: expect.objectContaining({
                username: "nuevo",
                rol: "Admin",
                activo: true,
                empleadoId: 1,
            }),
        }));
        const dataCreada = createSpy.mock.calls[0][0].data;
        expect(dataCreada.passwordHash).not.toBe("secreto123");
        expect(bcryptjs_1.default.compareSync("secreto123", dataCreada.passwordHash)).toBe(true);
        expect(r.permisos).toEqual([]);
        expect(r.empleado).toEqual({ id: 1, nombres: "Ana", apellidos: "García", cedula: "123" });
    });
});
describe("actualizarUsuario", () => {
    it("lanza 404 si el usuario no existe", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue(null);
        await expect((0, usuario_service_1.actualizarUsuario)(999, { rol: "X" })).rejects.toThrow("Usuario no encontrado");
    });
    it("lanza 409 si el nuevo username pertenece a otro usuario", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1, username: "viejo" });
        jest.spyOn(client_1.default.usuario, "findFirst").mockResolvedValue({ id: 2 });
        await expect((0, usuario_service_1.actualizarUsuario)(1, { username: "tomado" })).rejects.toThrow(/Ya existe un registro/i);
    });
    it("lanza 422 si el username viene vacío", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1, username: "viejo" });
        await expect((0, usuario_service_1.actualizarUsuario)(1, { username: "   " })).rejects.toThrow("El username no puede quedar vacío");
    });
    it("al cambiar la contraseña hashea y revoca todas las sesiones del usuario", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1, username: "Connor2431" });
        const updateSpy = jest.spyOn(client_1.default.usuario, "update").mockResolvedValue({
            id: 1,
            username: "Connor2431",
            rol: null,
            activo: true,
            createdAt: new Date(),
            empleado: null,
            permisos: [],
        });
        const sesionSpy = jest.spyOn(client_1.default.session, "updateMany").mockResolvedValue({ count: 2 });
        await (0, usuario_service_1.actualizarUsuario)(1, { password: "nuevaClave1" });
        const dataUpdate = updateSpy.mock.calls[0][0].data;
        expect(dataUpdate.passwordHash).not.toBe("nuevaClave1");
        expect(bcryptjs_1.default.compareSync("nuevaClave1", dataUpdate.passwordHash)).toBe(true);
        expect(sesionSpy).toHaveBeenCalledWith(expect.objectContaining({
            where: { usuarioId: 1 },
            data: { status: "REVOCADA" },
        }));
    });
    it("sin campos que actualizar devuelve el registro sin llamar update", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({
            id: 1,
            username: "Connor2431",
            rol: null,
            activo: true,
            createdAt: new Date(),
            empleado: null,
            permisos: [],
        });
        const updateSpy = jest.spyOn(client_1.default.usuario, "update");
        const r = await (0, usuario_service_1.actualizarUsuario)(1, {});
        expect(updateSpy).not.toHaveBeenCalled();
        expect(r.id).toBe(1);
        expect(r.permisos).toEqual([]);
    });
});
describe("cambiarEstadoUsuario", () => {
    /** Construye un "tx" falso para la transacción interactiva de Prisma. */
    function fakeTx(usuarioExiste) {
        return {
            usuario: {
                findUnique: jest.fn().mockResolvedValue(usuarioExiste ? { id: 1 } : null),
                update: jest.fn().mockResolvedValue({ id: 1 }),
            },
            session: {
                updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            },
        };
    }
    it("al desactivar, revoca todas las sesiones del usuario", async () => {
        const tx = fakeTx(true);
        jest.spyOn(client_1.default, "$transaction").mockImplementation(((cb) => cb(tx)));
        const r = await (0, usuario_service_1.cambiarEstadoUsuario)(1, false);
        expect(r.sesionesRevocadas).toBe(true);
        expect(tx.usuario.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 1 }, data: { activo: false } }));
        expect(tx.session.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 1 }, data: { status: "REVOCADA" } }));
    });
    it("al reactivar no toca las sesiones (quedan como histórico)", async () => {
        const tx = fakeTx(true);
        jest.spyOn(client_1.default, "$transaction").mockImplementation(((cb) => cb(tx)));
        const r = await (0, usuario_service_1.cambiarEstadoUsuario)(1, true);
        expect(r.sesionesRevocadas).toBe(false);
        expect(tx.usuario.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 1 }, data: { activo: true } }));
        expect(tx.session.updateMany).not.toHaveBeenCalled();
    });
    it("lanza 404 si el usuario no existe", async () => {
        const tx = fakeTx(false);
        jest.spyOn(client_1.default, "$transaction").mockImplementation(((cb) => cb(tx)));
        await expect((0, usuario_service_1.cambiarEstadoUsuario)(999, false)).rejects.toThrow("Usuario no encontrado");
    });
});
describe("asignarPermisosUsuario", () => {
    it("lanza 404 si el usuario no existe", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue(null);
        await expect((0, usuario_service_1.asignarPermisosUsuario)(999, ["ver_empleados"])).rejects.toThrow("Usuario no encontrado");
    });
    it("lanza 422 si algún permiso no existe en el catálogo", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1 });
        jest.spyOn(client_1.default.permiso, "findMany").mockResolvedValue([
            { id: 1, nombre: "ver_empleados" },
        ]);
        await expect((0, usuario_service_1.asignarPermisosUsuario)(1, ["ver_empleados", "permiso_fantasma"])).rejects.toThrow("Permisos desconocidos en el catálogo: permiso_fantasma");
    });
    it("reemplaza el conjunto completo: borra los anteriores y crea los nuevos", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1 });
        jest.spyOn(client_1.default.permiso, "findMany").mockResolvedValue([
            { id: 1, nombre: "ver_empleados" },
            { id: 2, nombre: "crear_empleados" },
        ]);
        const deleteSpy = jest.fn().mockResolvedValue({ count: 3 });
        const createSpy = jest.fn().mockResolvedValue({});
        const tx = {
            permisoUsuario: { deleteMany: deleteSpy, create: createSpy },
        };
        jest.spyOn(client_1.default, "$transaction").mockImplementation(((cb) => cb(tx)));
        const r = await (0, usuario_service_1.asignarPermisosUsuario)(1, ["crear_empleados", " ver_empleados ", "crear_empleados"]);
        expect(deleteSpy).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 1 } }));
        expect(createSpy).toHaveBeenCalledTimes(2);
        expect(r).toEqual(["crear_empleados", "ver_empleados"]);
    });
    it("con lista vacía solo borra los permisos existentes", async () => {
        jest.spyOn(client_1.default.usuario, "findUnique").mockResolvedValue({ id: 1 });
        const deleteSpy = jest.fn().mockResolvedValue({ count: 2 });
        jest.spyOn(client_1.default.permisoUsuario, "deleteMany").mockImplementation(deleteSpy);
        const r = await (0, usuario_service_1.asignarPermisosUsuario)(1, []);
        expect(deleteSpy).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 1 } }));
        expect(r).toEqual([]);
    });
});
//# sourceMappingURL=usuario.service.test.js.map