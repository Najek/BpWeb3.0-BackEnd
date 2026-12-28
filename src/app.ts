import express from "express";
import cors from "cors";
import { config } from "./config";
import authRoutes from "./routes/auth.routes";
import empleadoRoutes from "./routes/empleado.routes";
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

app.use("/api", authRoutes);
app.use("/api", empleadoRoutes);

// 404 de API y manejador global de errores (siempre al final)
app.use("/api", notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => console.log(`Servidor en puerto ${config.port}`));