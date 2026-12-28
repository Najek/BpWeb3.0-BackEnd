import { body } from "express-validator";

export const empleadoCreateValidator = [
  body("nombres")
    .isString().withMessage("Los nombres son obligatorios")
    .trim()
    .notEmpty().withMessage("Los nombres son obligatorios")
    .isLength({ min: 2, max: 100 }).withMessage("Los nombres deben tener entre 2 y 100 caracteres"),
  body("apellidos")
    .isString().withMessage("Los apellidos son obligatorios")
    .trim()
    .notEmpty().withMessage("Los apellidos son obligatorios")
    .isLength({ min: 2, max: 100 }).withMessage("Los apellidos deben tener entre 2 y 100 caracteres"),
  body("cedula")
    .isString().withMessage("La cédula es obligatoria")
    .trim()
    .notEmpty().withMessage("La cédula es obligatoria")
    .isLength({ min: 5, max: 20 }).withMessage("Cédula inválida"),
  body("sangre")
    .isString().withMessage("El grupo sanguíneo es obligatorio")
    .trim()
    .notEmpty().withMessage("El grupo sanguíneo es obligatorio")
    .isLength({ max: 10 }).withMessage("Grupo sanguíneo inválido"),
  body("correo")
    .isString().withMessage("El correo es obligatorio")
    .trim()
    .notEmpty().withMessage("El correo es obligatorio")
    .isEmail().withMessage("Correo inválido")
    .isLength({ max: 150 }).withMessage("Correo demasiado largo"),
];