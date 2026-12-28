export declare function obtenerEmpleados(): Promise<{
    id: number;
    createdAt: Date;
    updatedAt: Date;
    nombres: string;
    apellidos: string;
    cedula: string;
    nacimiento: Date | null;
    sangre: string;
    correo: string;
    celular: string | null;
    direccion: string | null;
    cargo: string | null;
    contactoEmergencia: string | null;
    numeroEmergencia: string | null;
    eps: string | null;
    pensiones: string | null;
    cesantias: string | null;
    arl: string | null;
    salario: number | null;
    fechaIngreso: Date | null;
    fechaTermino: Date | null;
    fotoUrl: string | null;
}[]>;
export declare function crearEmpleados(data: any): Promise<{
    id: number;
    createdAt: Date;
    updatedAt: Date;
    nombres: string;
    apellidos: string;
    cedula: string;
    nacimiento: Date | null;
    sangre: string;
    correo: string;
    celular: string | null;
    direccion: string | null;
    cargo: string | null;
    contactoEmergencia: string | null;
    numeroEmergencia: string | null;
    eps: string | null;
    pensiones: string | null;
    cesantias: string | null;
    arl: string | null;
    salario: number | null;
    fechaIngreso: Date | null;
    fechaTermino: Date | null;
    fotoUrl: string | null;
}>;
/**
 * Actualización parcial (PATCH). Semántica:
 *  - Campo ausente del body  → no se toca.
 *  - Campo presente con null/"" → se limpia (solo si no es obligatorio).
 *  - Campo presente con valor → se actualiza.
 */
export declare function actualizarEmpleado(id: number, data: Record<string, unknown>): Promise<{
    id: number;
    createdAt: Date;
    updatedAt: Date;
    nombres: string;
    apellidos: string;
    cedula: string;
    nacimiento: Date | null;
    sangre: string;
    correo: string;
    celular: string | null;
    direccion: string | null;
    cargo: string | null;
    contactoEmergencia: string | null;
    numeroEmergencia: string | null;
    eps: string | null;
    pensiones: string | null;
    cesantias: string | null;
    arl: string | null;
    salario: number | null;
    fechaIngreso: Date | null;
    fechaTermino: Date | null;
    fotoUrl: string | null;
} | null>;
/**
 * Baja laboral de un empleado (NO borra registros):
 *  1. Fija fechaTermino = ahora (si aún no tenía).
 *  2. Si tiene usuario de acceso asociado: lo desactiva y revoca todas sus sesiones.
 * Idempotente: aplicar la baja dos veces no tiene efectos secundarios.
 */
export declare function darDeBajaEmpleado(id: number): Promise<{
    usuarioBloqueado: boolean;
}>;
/**
 * Asigna una nueva foto a un empleado y elimina del disco la anterior
 * (best-effort). La foto ya fue procesada y guardada por foto.service.
 */
export declare function asignarFotoEmpleado(id: number, fotoUrl: string): Promise<void>;
//# sourceMappingURL=empleado.service.d.ts.map