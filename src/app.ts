import express from "express";
import cors from "cors";
import { config } from "./config";
import authRoutes from "./routes/auth.routes";
import empleadoRoutes from "./routes/empleado.routes";
import usuarioRoutes from "./routes/usuario.routes";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
    allowedHeaders: ["Authorization", "Content-Type", "X-Plataforma"],
  })
);
app.use(express.json());

// Archivos subidos (fotos de empleados). Sirve estáticamente con caché;
// los nombres de archivo son UUID, imposibles de adivinar.
app.use(
  "/uploads",
  express.static(config.uploadsDir, { maxAge: "7d", index: false })
);

app.use("/api", authRoutes);
app.use("/api", empleadoRoutes);
app.use("/api", usuarioRoutes);

// 404 de API y manejador global de errores (siempre al final)
app.use("/api", notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => console.log(`Servidor en puerto ${config.port}`));