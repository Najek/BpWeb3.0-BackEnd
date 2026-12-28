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

/**
 * Error de negocio para violaciones de unicidad (cédula, correo, username).
 * El manejador global lo traduce a 409 con un mensaje genérico seguro:
 * no se revela cuál campo duplicó para no facilitar enumeraciones.
 */
export class UniqueConstraintError extends AppError {
  constructor(campo: string) {
    super(409, `Ya existe un registro con ese ${campo}. Verifica la información e intenta de nuevo.`);
    this.name = "UniqueConstraintError";
  }
}