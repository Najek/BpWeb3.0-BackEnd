import { PrismaClient } from "@prisma/client";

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

const PERMISOS: { nombre: string; descripcion: string; categoria: string }[] = [
  // ── Empleados ─────────────────────────────────────────────────────────
  { nombre: "ver_empleados", descripcion: "Permite ver la lista de empleados", categoria: "Empleados" },
  { nombre: "crear_empleados", descripcion: "Permite registrar nuevos empleados", categoria: "Empleados" },
  { nombre: "editar_empleados", descripcion: "Permite modificar la información de empleados existentes", categoria: "Empleados" },
  { nombre: "eliminar_empleados", descripcion: "Permite dar de baja empleados (fija fecha de término y bloquea su usuario de acceso)", categoria: "Empleados" },
  // ── Usuarios ──────────────────────────────────────────────────────────
  { nombre: "ver_usuarios", descripcion: "Permite ver la lista de usuarios del sistema", categoria: "Usuarios" },
  { nombre: "crear_usuarios", descripcion: "Permite crear nuevos usuarios de acceso", categoria: "Usuarios" },
  { nombre: "editar_usuarios", descripcion: "Permite modificar usuario, contraseña, rol y permisos de otros usuarios", categoria: "Usuarios" },
  { nombre: "desactivar_usuarios", descripcion: "Permite desactivar o reactivar usuarios sin eliminarlos", categoria: "Usuarios" },
  { nombre: "eliminar_usuarios", descripcion: "Permite eliminar usuarios (equivalente a desactivar: solo desactivación, por integridad referencial)", categoria: "Usuarios" },
];

async function main() {
  for (const permiso of PERMISOS) {
    await prisma.permiso.upsert({
      where: { nombre: permiso.nombre },
      create: permiso,
      update: { descripcion: permiso.descripcion, categoria: permiso.categoria },
    });
  }

  const total = await prisma.permiso.count();
  console.log(`Seed de permisos completado: ${total} permisos en el catálogo.`);
}

const prisma = new PrismaClient();

main()
  .catch((e) => {
    console.error("Error ejecutando el seed de permisos:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());