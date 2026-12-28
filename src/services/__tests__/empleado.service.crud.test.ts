import prisma from "../../prisma/client";
import { actualizarEmpleado, darDeBajaEmpleado } from "../empleado.service";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("actualizarEmpleado", () => {
  it("lanza 404 si el empleado no existe", async () => {
    jest.spyOn(prisma.empleado, "findUnique").mockResolvedValue(null);

    await expect(actualizarEmpleado(999, { nombres: "Fantasma" })).rejects.toThrow(
      "Empleado no encontrado"
    );
  });

  it("actualiza solo los campos presentes en el body", async () => {
    jest
      .spyOn(prisma.empleado, "findUnique")
      .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" } as any);
    const updateSpy = jest
      .spyOn(prisma.empleado, "update")
      .mockResolvedValue({ id: 1, nombres: "Nuevo" } as any);
    jest.spyOn(prisma.empleado, "findFirst").mockResolvedValue(null);

    const r = await actualizarEmpleado(1, { nombres: "Nuevo", cargo: "Gerente" });

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({ nombres: "Nuevo", cargo: "Gerente" }),
      })
    );
    expect(r).toEqual({ id: 1, nombres: "Nuevo" });
  });

  it("rechaza limpiar un campo obligatorio (422)", async () => {
    jest
      .spyOn(prisma.empleado, "findUnique")
      .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" } as any);

    await expect(actualizarEmpleado(1, { nombres: "" })).rejects.toThrow(
      "El campo nombres no puede quedar vacío"
    );
  });

  it("lanza 409 si la cédula o el correo ya pertenecen a otro empleado", async () => {
    jest
      .spyOn(prisma.empleado, "findUnique")
      .mockResolvedValue({ id: 1, cedula: "123", correo: "a@b.co" } as any);
    jest
      .spyOn(prisma.empleado, "findFirst")
      .mockResolvedValue({ id: 2 } as any);

    await expect(
      actualizarEmpleado(1, { cedula: "999" })
    ).rejects.toThrow(/Ya existe un registro/i);
  });

  it("sin campos que actualizar devuelve el registro sin llamar update", async () => {
    jest
      .spyOn(prisma.empleado, "findUnique")
      .mockResolvedValue({ id: 1, nombres: "Solo", cedula: "123", correo: "a@b.co" } as any);
    const updateSpy = jest.spyOn(prisma.empleado, "update");

    const r = await actualizarEmpleado(1, {});

    expect(updateSpy).not.toHaveBeenCalled();
    expect(r).toEqual(expect.objectContaining({ id: 1 }));
  });
});

describe("darDeBajaEmpleado", () => {
  /** Construye un "tx" falso para la transacción interactiva de Prisma. */
  function fakeTx(opts: { empleado: any; usuarioExiste: boolean }) {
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
      .spyOn(prisma, "$transaction")
      .mockImplementation(((cb: any) => cb(tx)) as any);

    const r = await darDeBajaEmpleado(1);

    expect(r.usuarioBloqueado).toBe(true);
    expect(tx.empleado.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({ fechaTermino: expect.any(Date) }),
      })
    );
    expect(tx.usuario.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        data: { activo: false },
      })
    );
    expect(tx.session.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { usuarioId: 10 },
        data: { status: "REVOCADA" },
      })
    );
  });

  it("no toca usuarios cuando el empleado no tiene usuario asociado", async () => {
    const tx = fakeTx({ empleado: { id: 2, fechaTermino: null, usuario: null }, usuarioExiste: false });
    jest
      .spyOn(prisma, "$transaction")
      .mockImplementation(((cb: any) => cb(tx)) as any);

    const r = await darDeBajaEmpleado(2);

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
      .spyOn(prisma, "$transaction")
      .mockImplementation(((cb: any) => cb(tx)) as any);

    await darDeBajaEmpleado(3);

    expect(tx.empleado.update).not.toHaveBeenCalled();
  });

  it("lanza 404 si el empleado no existe", async () => {
    const tx = fakeTx({ empleado: null, usuarioExiste: false });
    jest
      .spyOn(prisma, "$transaction")
      .mockImplementation(((cb: any) => cb(tx)) as any);

    await expect(darDeBajaEmpleado(999)).rejects.toThrow("Empleado no encontrado");
  });
});