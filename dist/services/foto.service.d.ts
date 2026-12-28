/** Valida el archivo entrante y devuelve la URL relativa donde quedó guardado. */
export declare function procesarYGuardarFoto(buffer: Buffer, mimetype: string): Promise<string>;
/**
 * Elimina del disco una foto previa gestionada por el sistema.
 * Best-effort: si el archivo ya no existe, no es un error.
 */
export declare function eliminarFotoLocal(fotoUrl: string | null | undefined): Promise<void>;
//# sourceMappingURL=foto.service.d.ts.map