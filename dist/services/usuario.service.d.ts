/** Forma "plana" del usuario que sale por la API (nunca incluye passwordHash). */
export interface UsuarioFlat {
    id: number;
    username: string;
    rol: string | null;
    activo: boolean;
    createdAt: Date;
    empleado: {
        id: number;
        nombres: string;
        apellidos: string;
        cedula: string;
    } | null;
    permisos: string[];
}
/**
 * Lista usuarios: activos primero, luego alfabético por username.
 * (MySQL ordena BOOLEAN como 0/1, así que activo DESC pone los activos primero.)
 */
export declare function listarUsuarios(): Promise<UsuarioFlat[]>;
/**
 * Crea un usuario de acceso. Exige un empleado existente y sin usuario
 * (la relación es 1:1: Usuario.empleadoId es UNIQUE en la DB).
 */
export declare function crearUsuario(data: {
    username: string;
    password: string;
    rol?: unknown;
    empleadoId: number;
}): Promise<UsuarioFlat>;
/**
 * Edición parcial de un usuario. Semántica igual que empleados (PATCH):
 *  - Campo ausente → no se toca.
 *  - username presente → se actualiza (409 si pertenece a otro usuario).
 *  - password presente → se hashea y SE REVOCAN todas las sesiones del
 *    usuario (forced relogin; respuesta típica a un posible compromiso).
 *  - rol presente → null/"" lo limpia.
 * El campo activo NO se maneja aquí (PATCH /usuarios/:id/activo).
 */
export declare function actualizarUsuario(id: number, data: Record<string, unknown>): Promise<UsuarioFlat>;
/**
 * Activa/desactiva un usuario. Desactivar revoca todas sus sesiones
 * (tokens existentes dejan de funcionar al instante). Reactivar solo
 * habilita el login; las sesiones revocadas quedan como histórico.
 * Idempotente. Devuelve si se revocaron sesiones.
 */
export declare function cambiarEstadoUsuario(id: number, activo: boolean): Promise<{
    sesionesRevocadas: boolean;
}>;
/** Catálogo completo de permisos (para UI dirigida por datos). */
export declare function listarPermisos(): Promise<{
    id: number;
    nombre: string;
    descripcion: string | null;
    categoria: string | null;
}[]>;
/**
 * Reemplaza COMPLETO el conjunto de permisos de un usuario.
 * Valida que todos los nombres existan en el catálogo antes de tocar nada.
 */
export declare function asignarPermisosUsuario(id: number, nombres: string[]): Promise<string[]>;
//# sourceMappingURL=usuario.service.d.ts.map