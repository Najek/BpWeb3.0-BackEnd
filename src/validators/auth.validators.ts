import { body } from "express-validator";

/** Validación del cuerpo de POST /api/auth/login */
export const loginValidator = [
  body("username")
    .isString().withMessage("El usuario es obligatorio")
    .trim()
    .notEmpty().withMessage("El usuario es obligatorio")
    .isLength({ max: 100 }).withMessage("El usuario es demasiado largo"),
  body("password")
    .isString().withMessage("La contraseña es obligatoria")
    .notEmpty().withMessage("La contraseña es obligatoria")
    .isLength({ max: 128 }).withMessage("La contraseña es demasiado larga"),
];

/** Validación del cuerpo de POST /api/auth/refresh */
export const refreshValidator = [
  body("refreshToken")
    .isString().withMessage("Refresh token requerido")
    .notEmpty().withMessage("Refresh token requerido"),
];