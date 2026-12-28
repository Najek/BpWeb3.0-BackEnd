/**
 * Upload de fotos de empleados.
 * - Solo memoria (el procesamiento con sharp ocurre en el servicio).
 * - Límite duro de 10 MB y un solo archivo.
 * - El fileFilter rechaza MIME types que no sean imagen gestionable.
 */
export declare const uploadFoto: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
//# sourceMappingURL=upload.middleware.d.ts.map