import { Router } from "express";
import {
  getUsuarios,
  postUsuario,
  patchUsuario,
  patchEstadoUsuario,
  deleteUsuario,
  getPermisos,
  putPermisosUsuario,
} from "../controllers/usuario.controller";
import { requireAuth, requirePermiso, requireAnyPermiso } from "../middlewares/auth.middleware";
import {
  usuarioCreateValidator,
  usuarioUpdateValidator,
  permisosAsignarValidator,
} from "../validators/usuario.validators";
import { handleValidation } from "../middlewares/validation.middleware";

const router = Router();

// Catálogo de permisos (la UI de cualquier módulo se construye a partir de él)
router.get(
  "/permisos",
  requireAuth,
  requireAnyPermiso("ver_usuarios", "crear_usuarios", "editar_usuarios"),
  getPermisos
);

// Listado de usuarios (activos primero, luego alfabético por username)
router.get("/usuarios", requireAuth, requirePermiso("ver_usuarios"), getUsuarios);

// Creación de usuario (exige empleado existente y sin usuario de acceso)
router.post(
  "/usuarios",
  requireAuth,
  requirePermiso("crear_usuarios"),
  usuarioCreateValidator,
  handleValidation,
  postUsuario
);

// Edición parcial (username, password, rol). Cambiar la contraseña revoca
// todas las sesiones del usuario (forced relogin en todos sus dispositivos).
router.patch(
  "/usuarios/:id",
  requireAuth,
  requirePermiso("editar_usuarios"),
  usuarioUpdateValidator,
  handleValidation,
  patchUsuario
);

// Activar/desactivar. Desactivar revoca todas las sesiones al instante.
router.patch("/usuarios/:id/activo", requireAuth, requirePermiso("desactivar_usuarios"), patchEstadoUsuario);

// "Eliminar" = solo desactivación (no hay borrado físico: integridad referencial).
router.delete("/usuarios/:id", requireAuth, requirePermiso("eliminar_usuarios"), deleteUsuario);

// Reemplazo completo del conjunto de permisos del usuario
router.put(
  "/usuarios/:id/permisos",
  requireAuth,
  requirePermiso("editar_usuarios"),
  permisosAsignarValidator,
  handleValidation,
  putPermisosUsuario
);

export default router;