import { body, ValidationChain } from "express-validator";

/**
 * Validación de creación de usuario (POST /api/usuarios).
 * El empleado es obligatorio: todo usuario de acceso está vinculado 1:1
 * a un empleado (decisión de diseño; la DB lo impone con UNIQUE).
 */
export const usuarioCreateValidator: ValidationChain[] = [
  body("username")
    .isString().withMessage("El usuario (username) es obligatorio")
    .trim()
    .notEmpty().withMessage("El usuario (username) es obligatorio")
    .isLength({ min: 4, max: 50 }).withMessage("El username debe tener entre 4 y 50 caracteres"),
  body("password")
    .isString().withMessage("La contraseña es obligatoria")
    .notEmpty().withMessage("La contraseña es obligatoria")
    .isLength({ min: 5, max: 100 }).withMessage("La contraseña debe tener entre 5 y 100 caracteres"),
  body("rol")
    .optional({ nullable: true })
    .custom((valor: unknown) => {
      if (valor === undefined || valor === null) return true;
      if (typeof valor !== "string") return false;
      return valor.trim().length <= 50;
    }),
  body("empleadoId")
    .exists().withMessage("El empleado vinculado es obligatorio")
    .isInt({ min: 1 }).withMessage("El empleado vinculado es obligatorio"),
];

/**
 * Validación de edición parcial (PATCH /api/usuarios/:id).
 * - username: si viene presente, debe ser un texto no vacío de 4–50.
 * - password: si viene presente, debe tener 5–100 (no se permite "limpiarla").
 * - rol: acepta null/"" para limpiarlo.
 * El campo activo NO se toca aquí (ruta propia: PATCH /usuarios/:id/activo).
 */
export const usuarioUpdateValidator: ValidationChain[] = [
  body("username")
    .optional()
    .custom((valor: unknown) => {
      if (valor === undefined) return true;
      if (typeof valor !== "string") return false;
      const s = valor.trim();
      return s.length >= 4 && s.length <= 50;
    }),
  body("password")
    .optional()
    .custom((valor: unknown) => {
      if (valor === undefined) return true;
      if (typeof valor !== "string") return false;
      return valor.length >= 5 && valor.length <= 100;
    }),
  body("rol")
    .optional({ nullable: true })
    .custom((valor: unknown) => {
      if (valor === undefined || valor === null) return true;
      if (typeof valor !== "string") return false;
      return valor.trim().length <= 50;
    }),
];

/** Validación de asignación completa de permisos (PUT /usuarios/:id/permisos). */
export const permisosAsignarValidator: ValidationChain[] = [
  body("permisos")
    .exists().withMessage("Se requiere el arreglo 'permisos'")
    .isArray().withMessage("'permisos' debe ser un arreglo de nombres"),
  body("permisos.*")
    .isString().withMessage("Cada permiso debe ser un nombre (string)")
    .trim()
    .notEmpty().withMessage("Cada permiso debe ser un nombre (string)")
    .isLength({ max: 100 }).withMessage("Nombre de permiso demasiado largo"),
];