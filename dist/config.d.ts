import "dotenv/config";
export declare const config: {
    readonly port: number;
    /** Raíz de archivos subidos (fotos de empleados, etc.). */
    readonly uploadsDir: string;
    /** Subcarpeta donde viven las fotos de empleados. */
    readonly empleadosFotosDir: string;
    readonly jwtSecret: string;
    readonly corsOrigins: string[];
    readonly accessTokenTtlSeconds: number;
    readonly refreshTokenTtlDays: number;
    readonly loginRateLimitWindowMs: number;
    readonly loginRateLimitMax: number;
};
//# sourceMappingURL=config.d.ts.map