import "dotenv/config";
export declare const config: {
    readonly port: number;
    readonly jwtSecret: string;
    readonly corsOrigins: string[];
    readonly accessTokenTtlSeconds: number;
    readonly refreshTokenTtlDays: number;
    readonly loginRateLimitWindowMs: number;
    readonly loginRateLimitMax: number;
};
//# sourceMappingURL=config.d.ts.map