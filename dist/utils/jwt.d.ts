/**
 * El access token JWT lleva únicamente el id del usuario (`sub`).
 * Los permisos NO van en el token: se resuelven desde la base de datos
 * en cada request, así los cambios de permiso surten efecto de inmediato.
 */
export interface AccessTokenPayload {
    sub: number;
}
export declare function signAccessToken(userId: number): string;
export declare function verifyAccessToken(token: string): AccessTokenPayload;
//# sourceMappingURL=jwt.d.ts.map