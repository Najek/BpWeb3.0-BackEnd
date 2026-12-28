import { Router } from "express";
import {
  getEmpleados,
  postEmpleado,
  patchEmpleado,
  bajaEmpleado,
  subirFotoEmpleado,
} from "../controllers/empleado.controller";
import { requireAuth, requirePermiso, requireAnyPermiso } from "../middlewares/auth.middleware";
import { empleadoCreateValidator, empleadoUpdateValidator } from "../validators/empleado.validators";
import { handleValidation } from "../middlewares/validation.middleware";
import { uploadFoto } from "../middlewares/upload.middleware";

const router = Router();

// Listado de empleados (activos primero, luego alfabético)
router.get(
  "/empleados",
  requireAuth,
  requirePermiso("ver_empleados"),
  getEmpleados
);

// Registro de empleados
router.post(
  "/empleados",
  requireAuth,
  requirePermiso("crear_empleados"),
  empleadoCreateValidator,
  handleValidation,
  postEmpleado
);

// Edición parcial de un empleado
router.patch(
  "/empleados/:id",
  requireAuth,
  requirePermiso("editar_empleados"),
  empleadoUpdateValidator,
  handleValidation,
  patchEmpleado
);

// Baja laboral (etiqueta de estado: NO borra el registro). Si el empleado
// tiene usuario de acceso, éste se desactiva y sus sesiones se revocan.
router.delete(
  "/empleados/:id",
  requireAuth,
  requirePermiso("eliminar_empleados"),
  bajaEmpleado
);

// Subir/reemplazar foto (multipart, campo "foto"). Se acepta con permiso
// de crear o de editar empleados.
router.post(
  "/empleados/:id/foto",
  requireAuth,
  requireAnyPermiso("crear_empleados", "editar_empleados"),
  uploadFoto,
  subirFotoEmpleado
);

export default router;