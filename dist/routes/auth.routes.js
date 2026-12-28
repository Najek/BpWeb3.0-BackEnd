"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const config_1 = require("../config");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const auth_validators_1 = require("../validators/auth.validators");
const validation_middleware_1 = require("../middlewares/validation.middleware");
// Protección contra fuerza bruta en el login
const loginLimiter = (0, express_rate_limit_1.default)({
    windowMs: config_1.config.loginRateLimitWindowMs,
    max: config_1.config.loginRateLimitMax,
    message: {
        message: "Demasiados intentos de inicio de sesión. Espera unos minutos e inténtalo de nuevo.",
    },
});
const router = (0, express_1.Router)();
router.post("/auth/login", loginLimiter, auth_validators_1.loginValidator, validation_middleware_1.handleValidation, auth_controller_1.login);
router.post("/auth/refresh", auth_validators_1.refreshValidator, validation_middleware_1.handleValidation, auth_controller_1.refresh);
router.post("/auth/logout", auth_controller_1.logout);
router.get("/auth/me", auth_middleware_1.requireAuth, auth_controller_1.me);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map