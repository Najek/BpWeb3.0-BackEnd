/** Genera un token aleatorio criptográficamente seguro (para refresh tokens). */
export declare function newToken(): string;
/** Genera un identificador único (UUID v4). */
export declare function newId(): string;
/** Hash SHA-256 en hexadecimal. Se usa para guardar refresh tokens sin exponerlos. */
export declare function sha256(value: string): string;
//# sourceMappingURL=crypto.d.ts.map