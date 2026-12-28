import prisma from "../../prisma/client";
import bcrypt from "bcryptjs";
import {
  authenticateUser,
  crearSesion,
  rotarSesion,
  revocarFamilia,
} from "../auth.service";
import { sha256 } from "../../utils/crypto";

const PASS = "secreto-prueba";
let passwordHash: string;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASS, 4); // rounds bajos: velocidad en tests
});

afterEach(() => {
  jest.restoreAllMocks();
});

function usuarioFixture(overrides: Record<string, unknown> = {}): any {
  return {
    id: 1,
    username: "tester",
    passwordHash,
    activo: true,
    permisos: [{ permiso: { nombre: "ver_empleados" } }],
    empleado: { id: 1, nombres: "Test" },
    ...overrides,
  };
}

function sesionFixture(overrides: Record<string, unknown> = {}): any {
  return {
    id: "s1",
    usuarioId: 1,
    refreshTokenHash: "hash-viejo",
    jti: "j1",
    familyId: "fam-1",
    status: "ACTIVA",
    plataforma: "web",
    userAgent: "jest",
    ip: "127.0.0.1",
    expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
    lastUsedAt: null,
    ...overrides,
  };
}

describe("authenticateUser", () => {
  it("retorna el usuario con sus permisos cuando las credenciales son válidas", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(usuarioFixture());

    const r = await authenticateUser("tester", PASS);

    expect(r).not.toBeNull();
    expect(r!.id).toBe(1);
    expect(r!.username).toBe("tester");
    expect(r!.permisos).toEqual(["ver_empleados"]);
  });

  it("retorna null con contraseña incorrecta", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(usuarioFixture());

    const r = await authenticateUser("tester", "contrasena-mala");

    expect(r).toBeNull();
  });

  it("retorna null si el usuario está inactivo", async () => {
    jest
      .spyOn(prisma.usuario, "findUnique")
      .mockResolvedValue(usuarioFixture({ activo: false }));

    expect(await authenticateUser("tester", PASS)).toBeNull();
  });

  it("retorna null si el usuario no existe", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);

    expect(await authenticateUser("fantasma", PASS)).toBeNull();
  });
});

describe("crearSesion", () => {
  it("guarda el hash SHA-256 del token y crea la sesión como ACTIVA", async () => {
    const createSpy = jest
      .spyOn(prisma.session, "create")
      .mockResolvedValue(sesionFixture());

    const token = await crearSesion(1, {
      plataforma: "web",
      ip: "127.0.0.1",
      userAgent: "jest",
    });

    expect(token).toMatch(/^[a-f0-9]{96}$/);
    expect(createSpy).toHaveBeenCalledTimes(1);

    const data: any = (createSpy.mock.calls[0]![0] as any).data;
    expect(data.refreshTokenHash).toBe(sha256(token));
    expect(data.refreshTokenHash).not.toBe(token); // nunca se guarda el token en claro
    expect(data.status).toBe("ACTIVA");
    expect(data.usuarioId).toBe(1);
    expect(typeof data.familyId).toBe("string");
    expect(data.plataforma).toBe("web");
  });
});

describe("rotarSesion", () => {
  it("rota la sesión activa: marca la vieja como ROTADA y crea una nueva en la misma familia", async () => {
    const findSpy = jest
      .spyOn(prisma.session, "findUnique")
      .mockResolvedValue(sesionFixture());
    const updateSpy = jest
      .spyOn(prisma.session, "update")
      .mockResolvedValue(sesionFixture({ status: "ROTADA" }));
    const createSpy = jest
      .spyOn(prisma.session, "create")
      .mockResolvedValue(sesionFixture());
    jest.spyOn(prisma, "$transaction").mockResolvedValue([] as any);

    const r = await rotarSesion("token-viejo", { plataforma: "web" });

    expect(findSpy).toHaveBeenCalledWith({
      where: { refreshTokenHash: sha256("token-viejo") },
    });
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "s1" },
        data: expect.objectContaining({ status: "ROTADA" }),
      })
    );

    const newData: any = (createSpy.mock.calls[0]![0] as any).data;
    expect(newData.familyId).toBe("fam-1");
    expect(newData.status).toBe("ACTIVA");
    expect(newData.refreshTokenHash).toBe(sha256(r.refreshToken));

    expect(r.usuarioId).toBe(1);
    expect(r.refreshToken).toMatch(/^[a-f0-9]{96}$/);
    expect(r.refreshToken).not.toBe("token-viejo");
  });

  it("detecta reuso de un token ya rotado y revoca toda la familia", async () => {
    jest
      .spyOn(prisma.session, "findUnique")
      .mockResolvedValue(sesionFixture({ status: "ROTADA" }));
    const updateManySpy = jest
      .spyOn(prisma.session, "updateMany")
      .mockResolvedValue({ count: 2 } as any);

    await expect(rotarSesion("token-viejo", {})).rejects.toThrow(/comprometida/i);

    expect(updateManySpy).toHaveBeenCalledWith({
      where: { familyId: "fam-1" },
      data: { status: "REVOCADA" },
    });
  });

  it("rechaza una sesión revocada", async () => {
    jest
      .spyOn(prisma.session, "findUnique")
      .mockResolvedValue(sesionFixture({ status: "REVOCADA" }));

    await expect(rotarSesion("token", {})).rejects.toThrow(/revocada/i);
  });

  it("rechaza y revoca una sesión expirada", async () => {
    jest.spyOn(prisma.session, "findUnique").mockResolvedValue(
      sesionFixture({ expiresAt: new Date(Date.now() - 1000) })
    );
    const updateSpy = jest
      .spyOn(prisma.session, "update")
      .mockResolvedValue(sesionFixture());

    await expect(rotarSesion("token", {})).rejects.toThrow(/expirada/i);

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "REVOCADA" }),
      })
    );
  });

  it("rechaza un token desconocido", async () => {
    jest.spyOn(prisma.session, "findUnique").mockResolvedValue(null);

    await expect(rotarSesion("desconocido", {})).rejects.toThrow(/inválida/i);
  });
});

describe("revocarFamilia", () => {
  it("revoca todas las sesiones de la familia del token", async () => {
    jest.spyOn(prisma.session, "findUnique").mockResolvedValue(sesionFixture());
    const updateManySpy = jest
      .spyOn(prisma.session, "updateMany")
      .mockResolvedValue({ count: 1 } as any);

    await revocarFamilia("token");

    expect(updateManySpy).toHaveBeenCalledWith({
      where: { familyId: "fam-1" },
      data: { status: "REVOCADA" },
    });
  });

  it("no hace nada con un token desconocido (sin filtrar información)", async () => {
    jest.spyOn(prisma.session, "findUnique").mockResolvedValue(null);
    const updateManySpy = jest
      .spyOn(prisma.session, "updateMany")
      .mockResolvedValue({ count: 0 } as any);

    await revocarFamilia("desconocido");

    expect(updateManySpy).not.toHaveBeenCalled();
  });
});