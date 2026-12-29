import { ValidationChain } from "express-validator";
/**
 * Validación de creación de usuario (POST /api/usuarios).
 * El empleado es obligatorio: todo usuario de acceso está vinculado 1:1
 * a un empleado (decisión de diseño; la DB lo impone con UNIQUE).
 */
export declare const usuarioCreateValidator: ValidationChain[];
/**
 * Validación de edición parcial (PATCH /api/usuarios/:id).
 * - username: si viene presente, debe ser un texto no vacío de 4–50.
 * - password: si viene presente, debe tener 5–100 (no se permite "limpiarla").
 * - rol: acepta null/"" para limpiarlo.
 * El campo activo NO se toca aquí (ruta propia: PATCH /usuarios/:id/activo).
 */
export declare const usuarioUpdateValidator: ValidationChain[];
/** Validación de asignación completa de permisos (PUT /usuarios/:id/permisos). */
export declare const permisosAsignarValidator: ValidationChain[];
//# sourceMappingURL=usuario.validators.d.ts.map