"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = __importDefault(require("../../prisma/client"));
const empleado_service_1 = require("../empleado.service");
afterEach(() => {
    jest.restoreAllMocks();
});
describe("actualizarEmpleado", () => {
    it("lanza 404 si el empleado no existe", async () => {
        jest.spyOn(client_1.default.empleado, "findUnique").mockResolvedValue(null);
        await expect((0, empleado_service_1.actualizarEmpleado)(999, { nombres: "Fantasma" })).rejects.toThrow("Empleado no encontrado");
    });
    it("actualiza solo los campos presentes en el body", async () => {
        jest
            .spyOn(client_1.default.empleado, "findUnique")
            .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" });
        const updateSpy = jest
            .spyOn(client_1.default.empleado, "update")
            .mockResolvedValue({ id: 1, nombres: "Nuevo" });
        jest.spyOn(client_1.default.empleado, "findFirst").mockResolvedValue(null);
        const r = await (0, empleado_service_1.actualizarEmpleado)(1, { nombres: "Nuevo", cargo: "Gerente" });
        expect(updateSpy).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 1 },
            data: expect.objectContaining({ nombres: "Nuevo", cargo: "Gerente" }),
        }));
        expect(r).toEqual({ id: 1, nombres: "Nuevo" });
    });
    it("rechaza limpiar un campo obligatorio (422)", async () => {
        jest
            .spyOn(client_1.default.empleado, "findUnique")
            .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" });
        await expect((0, empleado_service_1.actualizarEmpleado)(1, { nombres: "" })).rejects.toThrow("El campo nombres no puede quedar vacío");
    });
    it("lanza 409 si la cédula o el correo ya pertenecen a otro empleado", async () => {
        jest
            .spyOn(client_1.default.empleado, "findUnique")
            .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" });
        jest
            .spyOn(client_1.default.empleado, "findFirst")
            .mockResolvedValue({ id: 2 });
        await expect((0, empleado_service_1.actualizarEmpleado)(1, { cedula: "999" })).rejects.toThrow(/Ya existe un registro/i);
    });
    it("sin campos que actualizar devuelve el registro sin llamar update", async () => {
        jest
            .spyOn(client_1.default.empleado, "findUnique")
            .mockResolvedValue({ id: 1, nombres: "Solo", cedula: "123", correo: "a@b.co" });
        const updateSpy = jest.spyOn(client_1.default.empleado, "update");
        const r = await (0, empleado_service_1.actualizarEmpleado)(1, {});
        expect(updateSpy).not.toHaveBeenCalled();
        expect(r).toEqual(expect.objectContaining({ id: 1 }));
    });
});
describe("darDeBajaEmpleado", () => {
    /** Construye un "tx" falso para la transacción interactiva de Prisma. */
    function fakeTx(opts) {
        return {
            empleado: {
                findUnique: jest.fn().mockResolvedValue(opts.empleado),
                update: jest.fn().mockResolvedValue(opts.empleado),
            },
            usuario: {
                update: jest.fn().mockResolvedValue({ id: opts.empleado?.usuario?.id ?? 0 }),
            },
            session: {
                updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            },
        };
    }
    it("fija fechaTermino, desactiva el usuario asociado y revoca sus sesiones", async () => {
        const empleadoConUsuario = {
            id: 1,
            fechaTermino: null,
            usuario: { id: 10 },
        };
        const tx = fakeTx({ empleado: empleadoConUsuario, usuarioExiste: true });
        jest
            .spyOn(client_1.default, "$transaction")
            .mockImplementation(((cb) => cb(tx)));
        const r = await (0, empleado_service_1.darDeBajaEmpleado)(1);
        expect(r.usuarioBloqueado).toBe(true);
        expect(tx.empleado.update).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 1 },
            data: expect.objectContaining({ fechaTermino: expect.any(Date) }),
        }));
        expect(tx.usuario.update).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 10 },
            data: { activo: false },
        }));
        expect(tx.session.updateMany).toHaveBeenCalledWith(expect.objectContaining({
            where: { usuarioId: 10 },
            data: { status: "REVOCADA" },
        }));
    });
    it("no toca usuarios cuando el empleado no tiene usuario asociado", async () => {
        const tx = fakeTx({ empleado: { id: 2, fechaTermino: null, usuario: null }, usuarioExiste: false });
        jest
            .spyOn(client_1.default, "$transaction")
            .mockImplementation(((cb) => cb(tx)));
        const r = await (0, empleado_service_1.darDeBajaEmpleado)(2);
        expect(r.usuarioBloqueado).toBe(false);
        expect(tx.usuario.update).not.toHaveBeenCalled();
        expect(tx.session.updateMany).not.toHaveBeenCalled();
    });
    it("es idempotente: si ya tenía fechaTermino no la sobrescribe", async () => {
        const fechaOriginal = new Date("2026-01-01T00:00:00Z");
        const tx = fakeTx({
            empleado: { id: 3, fechaTermino: fechaOriginal, usuario: null },
            usuarioExiste: false,
        });
        jest
            .spyOn(client_1.default, "$transaction")
            .mockImplementation(((cb) => cb(tx)));
        await (0, empleado_service_1.darDeBajaEmpleado)(3);
        expect(tx.empleado.update).not.toHaveBeenCalled();
    });
    it("lanza 404 si el empleado no existe", async () => {
        const tx = fakeTx({ empleado: null, usuarioExiste: false });
        jest
            .spyOn(client_1.default, "$transaction")
            .mockImplementation(((cb) => cb(tx)));
        await expect((0, empleado_service_1.darDeBajaEmpleado)(999)).rejects.toThrow("Empleado no encontrado");
    });
});
//# sourceMappingURL=empleado.service.crud.test.js.map