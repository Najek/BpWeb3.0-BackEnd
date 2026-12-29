"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const usuario_controller_1 = require("../controllers/usuario.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const usuario_validators_1 = require("../validators/usuario.validators");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const router = (0, express_1.Router)();
// Catálogo de permisos (la UI de cualquier módulo se construye a partir de él)
router.get("/permisos", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireAnyPermiso)("ver_usuarios", "crear_usuarios", "editar_usuarios"), usuario_controller_1.getPermisos);
// Listado de usuarios (activos primero, luego alfabético por username)
router.get("/usuarios", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("ver_usuarios"), usuario_controller_1.getUsuarios);
// Creación de usuario (exige empleado existente y sin usuario de acceso)
router.post("/usuarios", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("crear_usuarios"), usuario_validators_1.usuarioCreateValidator, validation_middleware_1.handleValidation, usuario_controller_1.postUsuario);
// Edición parcial (username, password, rol). Cambiar la contraseña revoca
// todas las sesiones del usuario (forced relogin en todos sus dispositivos).
router.patch("/usuarios/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("editar_usuarios"), usuario_validators_1.usuarioUpdateValidator, validation_middleware_1.handleValidation, usuario_controller_1.patchUsuario);
// Activar/desactivar. Desactivar revoca todas las sesiones al instante.
router.patch("/usuarios/:id/activo", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("desactivar_usuarios"), usuario_controller_1.patchEstadoUsuario);
// "Eliminar" = solo desactivación (no hay borrado físico: integridad referencial).
router.delete("/usuarios/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("eliminar_usuarios"), usuario_controller_1.deleteUsuario);
// Reemplazo completo del conjunto de permisos del usuario
router.put("/usuarios/:id/permisos", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("editar_usuarios"), usuario_validators_1.permisosAsignarValidator, validation_middleware_1.handleValidation, usuario_controller_1.putPermisosUsuario);
exports.default = router;
//# sourceMappingURL=usuario.routes.js.map