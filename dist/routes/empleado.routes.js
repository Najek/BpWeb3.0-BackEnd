"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const empleado_controller_1 = require("../controllers/empleado.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const empleado_validators_1 = require("../validators/empleado.validators");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const router = (0, express_1.Router)();
// Listado de empleados (activos primero, luego alfabético)
router.get("/empleados", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("ver_empleados"), empleado_controller_1.getEmpleados);
// Registro de empleados
router.post("/empleados", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("crear_empleados"), empleado_validators_1.empleadoCreateValidator, validation_middleware_1.handleValidation, empleado_controller_1.postEmpleado);
// Edición parcial de un empleado
router.patch("/empleados/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("editar_empleados"), empleado_validators_1.empleadoUpdateValidator, validation_middleware_1.handleValidation, empleado_controller_1.patchEmpleado);
// Baja laboral (etiqueta de estado: NO borra el registro). Si el empleado
// tiene usuario de acceso, éste se desactiva y sus sesiones se revocan.
router.delete("/empleados/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requirePermiso)("eliminar_empleados"), empleado_controller_1.bajaEmpleado);
// Subir/reemplazar foto (multipart, campo "foto"). Se acepta con permiso
// de crear o de editar empleados.
router.post("/empleados/:id/foto", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireAnyPermiso)("crear_empleados", "editar_empleados"), upload_middleware_1.uploadFoto, empleado_controller_1.subirFotoEmpleado);
exports.default = router;
//# sourceMappingURL=empleado.routes.js.map