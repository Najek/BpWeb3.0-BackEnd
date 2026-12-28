"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
/**
 * Semilla del catálogo de PERMISOS del sistema (fuente de verdad).
 *
 * Cada función del sistema que requiera autorización debe tener aquí su permiso.
 * Ejecutar con: npm run db:seed
 *
 * El seed es idempotente (upsert por nombre): se puede correr las veces
 * que sea necesario sin duplicar registros. Los permisos asignados a usuarios
 * NO se tocan; solo se sincroniza el catálogo.
 */
const PERMISOS = [
    // ── Empleados ─────────────────────────────────────────────────────────
    { nombre: "ver_empleados", descripcion: "Permite ver la lista de empleados" },
    { nombre: "crear_empleados", descripcion: "Permite registrar nuevos empleados" },
    { nombre: "editar_empleados", descripcion: "Permite modificar la información de empleados existentes" },
    { nombre: "eliminar_empleados", descripcion: "Permite dar de baja empleados (fija fecha de término y bloquea su usuario de acceso)" },
    // ── Usuarios (sección pendiente de desarrollo — Paso 2) ──────────────
    { nombre: "ver_usuarios", descripcion: "Permite ver la lista de usuarios del sistema" },
    { nombre: "crear_usuarios", descripcion: "Permite crear nuevos usuarios de acceso" },
    { nombre: "editar_usuarios", descripcion: "Permite modificar la información y los permisos de usuarios" },
    { nombre: "desactivar_usuarios", descripcion: "Permite desactivar o reactivar usuarios sin eliminarlos" },
    { nombre: "eliminar_usuarios", descripcion: "Permite eliminar usuarios de prueba (uso excepcional)" },
];
async function main() {
    for (const permiso of PERMISOS) {
        await prisma.permiso.upsert({
            where: { nombre: permiso.nombre },
            create: permiso,
            update: { descripcion: permiso.descripcion },
        });
    }
    const total = await prisma.permiso.count();
    console.log(`Seed de permisos completado: ${total} permisos en el catálogo.`);
}
const prisma = new client_1.PrismaClient();
main()
    .catch((e) => {
    console.error("Error ejecutando el seed de permisos:", e);
    process.exit(1);
})
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map