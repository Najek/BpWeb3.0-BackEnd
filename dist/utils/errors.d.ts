/**
 * Error con estado HTTP asociado. Cualquier AppError lanzado desde
 * servicios/controladores es capturado por el middleware global de errores.
 */
export declare class AppError extends Error {
    readonly status: number;
    constructor(status: number, message: string);
}
//# sourceMappingURL=errors.d.ts.map