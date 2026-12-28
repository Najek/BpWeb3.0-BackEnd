"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
function signAccessToken(userId) {
    return jsonwebtoken_1.default.sign({ sub: userId }, config_1.config.jwtSecret, {
        expiresIn: config_1.config.accessTokenTtlSeconds,
    });
}
function verifyAccessToken(token) {
    const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwtSecret);
    if (typeof decoded === "string" || typeof decoded.sub !== "number") {
        throw new jsonwebtoken_1.default.JsonWebTokenError("Payload de token inválido");
    }
    return { sub: decoded.sub };
}
//# sourceMappingURL=jwt.js.map