import prisma from "../../prisma/client";
import bcrypt from "bcryptjs";
import {
  crearUsuario,
  actualizarUsuario,
  cambiarEstadoUsuario,
  asignarPermisosUsuario,
} from "../usuario.service";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("crearUsuario", () => {
  it("lanza 404 si el empleado vinculado no existe", async () => {
    jest.spyOn(prisma.empleado, "findUnique").mockResolvedValue(null);

    await expect(
      crearUsuario({ username: "nuevo", password: "12345", empleadoId: 999 })
    ).rejects.toThrow("Empleado no encontrado");
  });

  it("lanza 409 si el empleado ya tiene un usuario de acceso", async () => {
    jest.spyOn(prisma.empleado, "findUnique").mockResolvedValue({ id: 1 } as any);
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 10 } as any);

    await expect(
      crearUsuario({ username: "nuevo", password: "12345", empleadoId: 1 })
    ).rejects.toThrow("ya tiene un usuario de acceso");
  });

  it("lanza 409 si el username ya está en uso", async () => {
    jest.spyOn(prisma.empleado, "findUnique").mockResolvedValue({ id: 1 } as any);
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);
    jest.spyOn(prisma.usuario, "findFirst").mockResolvedValue({ id: 5 } as any);

    await expect(
      crearUsuario({ username: " Connor2431 ", password: "12345", empleadoId: 1 })
    ).rejects.toThrow(/Ya existe un registro/i);
  });

  it("crea el usuario con la contraseña hasheada (bcrypt) y el rol normalizado", async () => {
    jest.spyOn(prisma.empleado, "findUnique").mockResolvedValue({ id: 1 } as any);
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);
    jest.spyOn(prisma.usuario, "findFirst").mockResolvedValue(null);
    const createSpy = jest.spyOn(prisma.usuario, "create").mockResolvedValue({
      id: 2,
      username: "nuevo",
      rol: "Admin",
      activo: true,
      createdAt: new Date(),
      empleado: { id: 1, nombres: "Ana", apellidos: "García", cedula: "123" },
      permisos: [],
    } as any);

    const r = await crearUsuario({
      username: "  nuevo  ",
      password: "secreto123",
      rol: "  Admin  ",
      empleadoId: 1,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          username: "nuevo",
          rol: "Admin",
          activo: true,
          empleadoId: 1,
        }),
      })
    );
    const dataCreada = createSpy.mock.calls[0]![0].data as { passwordHash: string };
    expect(dataCreada.passwordHash).not.toBe("secreto123");
    expect(bcrypt.compareSync("secreto123", dataCreada.passwordHash)).toBe(true);
    expect(r.permisos).toEqual([]);
    expect(r.empleado).toEqual({ id: 1, nombres: "Ana", apellidos: "García", cedula: "123" });
  });
});

describe("actualizarUsuario", () => {
  it("lanza 404 si el usuario no existe", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);

    await expect(actualizarUsuario(999, { rol: "X" })).rejects.toThrow("Usuario no encontrado");
  });

  it("lanza 409 si el nuevo username pertenece a otro usuario", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1, username: "viejo" } as any);
    jest.spyOn(prisma.usuario, "findFirst").mockResolvedValue({ id: 2 } as any);

    await expect(actualizarUsuario(1, { username: "tomado" })).rejects.toThrow(/Ya existe un registro/i);
  });

  it("lanza 422 si el username viene vacío", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1, username: "viejo" } as any);

    await expect(actualizarUsuario(1, { username: "   " })).rejects.toThrow(
      "El username no puede quedar vacío"
    );
  });

  it("al cambiar la contraseña hashea y revoca todas las sesiones del usuario", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1, username: "Connor2431" } as any);
    const updateSpy = jest.spyOn(prisma.usuario, "update").mockResolvedValue({
      id: 1,
      username: "Connor2431",
      rol: null,
      activo: true,
      createdAt: new Date(),
      empleado: null,
      permisos: [],
    } as any);
    const sesionSpy = jest.spyOn(prisma.session, "updateMany").mockResolvedValue({ count: 2 } as any);

    await actualizarUsuario(1, { password: "nuevaClave1" });

    const dataUpdate = updateSpy.mock.calls[0]![0].data as { passwordHash: string };
    expect(dataUpdate.passwordHash).not.toBe("nuevaClave1");
    expect(bcrypt.compareSync("nuevaClave1", dataUpdate.passwordHash)).toBe(true);
    expect(sesionSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { usuarioId: 1 },
        data: { status: "REVOCADA" },
      })
    );
  });

  it("sin campos que actualizar devuelve el registro sin llamar update", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({
      id: 1,
      username: "Connor2431",
      rol: null,
      activo: true,
      createdAt: new Date(),
      empleado: null,
      permisos: [],
    } as any);
    const updateSpy = jest.spyOn(prisma.usuario, "update");

    const r = await actualizarUsuario(1, {});

    expect(updateSpy).not.toHaveBeenCalled();
    expect(r.id).toBe(1);
    expect(r.permisos).toEqual([]);
  });
});

describe("cambiarEstadoUsuario", () => {
  /** Construye un "tx" falso para la transacción interactiva de Prisma. */
  function fakeTx(usuarioExiste: boolean) {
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
    jest.spyOn(prisma, "$transaction").mockImplementation(((cb: any) => cb(tx)) as any);

    const r = await cambiarEstadoUsuario(1, false);

    expect(r.sesionesRevocadas).toBe(true);
    expect(tx.usuario.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 1 }, data: { activo: false } })
    );
    expect(tx.session.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { usuarioId: 1 }, data: { status: "REVOCADA" } })
    );
  });

  it("al reactivar no toca las sesiones (quedan como histórico)", async () => {
    const tx = fakeTx(true);
    jest.spyOn(prisma, "$transaction").mockImplementation(((cb: any) => cb(tx)) as any);

    const r = await cambiarEstadoUsuario(1, true);

    expect(r.sesionesRevocadas).toBe(false);
    expect(tx.usuario.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 1 }, data: { activo: true } })
    );
    expect(tx.session.updateMany).not.toHaveBeenCalled();
  });

  it("lanza 404 si el usuario no existe", async () => {
    const tx = fakeTx(false);
    jest.spyOn(prisma, "$transaction").mockImplementation(((cb: any) => cb(tx)) as any);

    await expect(cambiarEstadoUsuario(999, false)).rejects.toThrow("Usuario no encontrado");
  });
});

describe("asignarPermisosUsuario", () => {
  it("lanza 404 si el usuario no existe", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);

    await expect(asignarPermisosUsuario(999, ["ver_empleados"])).rejects.toThrow(
      "Usuario no encontrado"
    );
  });

  it("lanza 422 si algún permiso no existe en el catálogo", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1 } as any);
    jest.spyOn(prisma.permiso, "findMany").mockResolvedValue([
      { id: 1, nombre: "ver_empleados" },
    ] as any);

    await expect(
      asignarPermisosUsuario(1, ["ver_empleados", "permiso_fantasma"])
    ).rejects.toThrow("Permisos desconocidos en el catálogo: permiso_fantasma");
  });

  it("reemplaza el conjunto completo: borra los anteriores y crea los nuevos", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1 } as any);
    jest.spyOn(prisma.permiso, "findMany").mockResolvedValue([
      { id: 1, nombre: "ver_empleados" },
      { id: 2, nombre: "crear_empleados" },
    ] as any);

    const deleteSpy = jest.fn().mockResolvedValue({ count: 3 });
    const createSpy = jest.fn().mockResolvedValue({});
    const tx = {
      permisoUsuario: { deleteMany: deleteSpy, create: createSpy },
    };
    jest.spyOn(prisma, "$transaction").mockImplementation(((cb: any) => cb(tx)) as any);

    const r = await asignarPermisosUsuario(1, ["crear_empleados", " ver_empleados ", "crear_empleados"]);

    expect(deleteSpy).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 1 } }));
    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(r).toEqual(["crear_empleados", "ver_empleados"]);
  });

  it("con lista vacía solo borra los permisos existentes", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({ id: 1 } as any);
    const deleteSpy = jest.fn().mockResolvedValue({ count: 2 });
    jest.spyOn(prisma.permisoUsuario, "deleteMany").mockImplementation(deleteSpy as any);

    const r = await asignarPermisosUsuario(1, []);

    expect(deleteSpy).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 1 } }));
    expect(r).toEqual([]);
  });
});