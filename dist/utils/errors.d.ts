/**
 * Error con estado HTTP asociado. Cualquier AppError lanzado desde
 * servicios/controladores es capturado por el middleware global de errores.
 */
export declare class AppError extends Error {
    readonly status: number;
    constructor(status: number, message: string);
}
/**
 * Error de negocio para violaciones de unicidad (cédula, correo, username).
 * El manejador global lo traduce a 409 con un mensaje genérico seguro:
 * no se revela cuál campo duplicó para no facilitar enumeraciones.
 */
export declare class UniqueConstraintError extends AppError {
    constructor(campo: string);
}
//# sourceMappingURL=errors.d.ts.map