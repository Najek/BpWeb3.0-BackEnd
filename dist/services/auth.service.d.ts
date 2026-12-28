export interface MetaSesion {
    userAgent?: string | null;
    ip?: string | null;
    plataforma?: string | null;
}
/** Autentica credenciales y devuelve el usuario con sus permisos (nombres). */
export declare function authenticateUser(username: string, password: string): Promise<{
    id: number;
    username: string;
    permisos: string[];
    empleado: {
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
    };
} | null>;
/**
 * Crea una nueva familia de sesiones y devuelve el refresh token en claro
 * (el único momento en que existe; en la DB solo se guarda su hash).
 */
export declare function crearSesion(usuarioId: number, meta: MetaSesion): Promise<string>;
/**
 * Rota un refresh token: la fila presentada pasa a ROTADA y se crea una nueva
 * con el mismo familyId. Si se presenta un token ya ROTADO, se asume robo y
 * se revoca TODA la familia (detección de reuso).
 */
export declare function rotarSesion(refreshToken: string, meta: MetaSesion): Promise<{
    usuarioId: number;
    refreshToken: string;
}>;
/** Revoca todas las sesiones de la familia del refresh token dado (logout). */
export declare function revocarFamilia(refreshToken: string): Promise<void>;
/** Perfil completo del usuario autenticado (sin passwordHash) para GET /api/auth/me */
export declare function obtenerPerfilUsuario(usuarioId: number): Promise<{
    id: number;
    username: string;
    activo: boolean;
    createdAt: Date;
    empleado: {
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
    };
    permisos: {
        permiso: {
            nombre: string;
            descripcion: string | null;
        };
    }[];
} | null>;
//# sourceMappingURL=auth.service.d.ts.map