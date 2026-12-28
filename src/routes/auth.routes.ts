import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { config } from "../config";
import { login, refresh, logout, me } from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { loginValidator, refreshValidator } from "../validators/auth.validators";
import { handleValidation } from "../middlewares/validation.middleware";

// Protección contra fuerza bruta en el login
const loginLimiter = rateLimit({
  windowMs: config.loginRateLimitWindowMs,
  max: config.loginRateLimitMax,
  message: {
    message: "Demasiados intentos de inicio de sesión. Espera unos minutos e inténtalo de nuevo.",
  },
});

const router = Router();

router.post("/auth/login", loginLimiter, loginValidator, handleValidation, login);
router.post("/auth/refresh", refreshValidator, handleValidation, refresh);
router.post("/auth/logout", logout);
router.get("/auth/me", requireAuth, me);

export default router;