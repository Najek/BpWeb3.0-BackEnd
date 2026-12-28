/**
 * Error con estado HTTP asociado. Cualquier AppError lanzado desde
 * servicios/controladores es capturado por el middleware global de errores.
 */
export class AppError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}