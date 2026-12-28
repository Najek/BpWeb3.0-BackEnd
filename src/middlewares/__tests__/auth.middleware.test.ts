import type { Request } from "express";
import jwt from "jsonwebtoken";
import {
  requireAuth,
  requirePermiso,
  requireAnyPermiso,
  type AuthRequest,
} from "../auth.middleware";
import { signAccessToken } from "../../utils/jwt";
import { AppError } from "../../utils/errors";
import prisma from "../../prisma/client";

afterEach(() => {
  jest.restoreAllMocks();
});

function fakeReq(headers: Record<string, string | undefined> = {}): Request {
  return { headers } as unknown as Request;
}

function fakeRes(): any {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

/** Extrae el AppError con el que next() fue llamado (requireAuth delega al manejador global). */
function errorDeNext(next: jest.Mock): AppError {
  expect(next).toHaveBeenCalledWith(expect.any(AppError));
  return next.mock.calls[0]![0] as AppError;
}

describe("requireAuth", () => {
  it("rechaza requests sin header de autorización (401)", async () => {
    const next = jest.fn();
    await requireAuth(fakeReq(), fakeRes(), next);

    expect(errorDeNext(next).status).toBe(401);
  });

  it("rechaza un formato de token inválido (401)", async () => {
    const next = jest.fn();
    await requireAuth(fakeReq({ authorization: "TokenSinBearer" }), fakeRes(), next);

    expect(errorDeNext(next).status).toBe(401);
  });

  it("rechaza un token firmado con otro secreto (401)", async () => {
    const forjado = jwt.sign({ sub: 1 }, "otro-secreto-completamente-diferente");
    const next = jest.fn();
    await requireAuth(fakeReq({ authorization: `Bearer ${forjado}` }), fakeRes(), next);

    expect(errorDeNext(next).status).toBe(401);
  });

  it("acepta un token válido de un usuario activo y adjunta usuario + permisos", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({
      id: 1,
      username: "tester",
      activo: true,
      permisos: [{ permiso: { nombre: "ver_empleados" } }],
    } as any);

    const token = signAccessToken(1);
    const req = fakeReq({ authorization: `Bearer ${token}` }) as AuthRequest;
    const next = jest.fn();

    await requireAuth(req, fakeRes(), next);

    expect(next).not.toHaveBeenCalledWith(expect.any(AppError));
    expect(req.user).toEqual({
      id: 1,
      username: "tester",
      permisos: ["ver_empleados"],
    });
  });

  it("rechaza un token válido cuyo usuario fue desactivado (401)", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue({
      id: 1,
      username: "tester",
      activo: false,
      permisos: [],
    } as any);

    const token = signAccessToken(1);
    const next = jest.fn();
    await requireAuth(fakeReq({ authorization: `Bearer ${token}` }), fakeRes(), next);

    expect(errorDeNext(next).status).toBe(401);
  });

  it("rechaza un token válido cuyo usuario ya no existe (401)", async () => {
    jest.spyOn(prisma.usuario, "findUnique").mockResolvedValue(null);

    const token = signAccessToken(1);
    const next = jest.fn();
    await requireAuth(fakeReq({ authorization: `Bearer ${token}` }), fakeRes(), next);

    expect(errorDeNext(next).status).toBe(401);
  });
});

describe("requirePermiso", () => {
  it("responde 403 si no hay usuario en la request", () => {
    const res = fakeRes();
    const next = jest.fn();

    requirePermiso("ver_empleados")({} as Request, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("responde 403 si el usuario no tiene el permiso", () => {
    const res = fakeRes();
    const next = jest.fn();
    const req = { user: { id: 1, username: "x", permisos: [] } } as unknown as Request;

    requirePermiso("ver_empleados")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("permite el acceso si el usuario tiene el permiso", () => {
    const res = fakeRes();
    const next = jest.fn();
    const req = {
      user: { id: 1, username: "x", permisos: ["ver_empleados", "crear_empleados"] },
    } as unknown as Request;

    requirePermiso("ver_empleados")(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe("requireAnyPermiso", () => {
  it("responde 403 si no hay usuario en la request", () => {
    const res = fakeRes();
    const next = jest.fn();

    requireAnyPermiso("crear_empleados", "editar_empleados")({} as Request, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("responde 403 si el usuario no tiene ninguno de los permisos", () => {
    const res = fakeRes();
    const next = jest.fn();
    const req = { user: { id: 1, username: "x", permisos: ["ver_empleados"] } } as unknown as Request;

    requireAnyPermiso("crear_empleados", "editar_empleados")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("permite el acceso si el usuario tiene al menos uno de los permisos", () => {
    const res = fakeRes();
    const next = jest.fn();
    const req = { user: { id: 1, username: "x", permisos: ["editar_empleados"] } } as unknown as Request;

    requireAnyPermiso("crear_empleados", "editar_empleados")(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});