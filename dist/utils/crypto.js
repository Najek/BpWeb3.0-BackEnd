"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.newToken = newToken;
exports.newId = newId;
exports.sha256 = sha256;
const crypto_1 = __importDefault(require("crypto"));
/** Genera un token aleatorio criptográficamente seguro (para refresh tokens). */
function newToken() {
    return crypto_1.default.randomBytes(48).toString("hex");
}
/** Genera un identificador único (UUID v4). */
function newId() {
    return crypto_1.default.randomUUID();
}
/** Hash SHA-256 en hexadecimal. Se usa para guardar refresh tokens sin exponerlos. */
function sha256(value) {
    return crypto_1.default.createHash("sha256").update(value).digest("hex");
}
//# sourceMappingURL=crypto.js.map