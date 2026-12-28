# Contrato de API — Empleados

Base: `http://localhost:4000/api` · Todas las rutas requieren `Authorization: Bearer <accessToken>` salvo indicación contraria.

## Política de datos: nada se borra físicamente

El sistema conserva **todo registro** (empleados, usuarios, futuro inventario). "Eliminar" un empleado es una **baja laboral** (etiqueta de estado vía `fechaTermino`). El borrado físico queda reservado como operación excepcional y explícita (usuarios de prueba), nunca como comportamiento por defecto.

## Endpoints

### `GET /api/empleados`
Permiso: `ver_empleados`.

Lista empleados ordenados por el servidor: **activos primero** (`fechaTermino` NULL — MySQL los ordena primero con ASC), luego alfabético por nombres y apellidos. Los dados de baja quedan al final.

**Respuesta 200:** array de empleados con todos sus campos (incluye `fechaTermino: string | null` y `fotoUrl: string | null`).

---

### `POST /api/empleados`
Permiso: `crear_empleados`.

**Request:**
```json
{
  "nombres": "Ana", "apellidos": "García", "cedula": "12345",
  "sangre": "O+", "correo": "ana@empresa.com",
  "celular": "3001234567", "direccion": "...", "cargo": "...",
  "contactoEmergencia": "...", "numeroEmergencia": "...",
  "eps": "...", "pensiones": "...", "cesantias": "...", "arl": "...",
  "salario": 1500000, "fechaIngreso": "2026-01-15", "fechaTermino": null
}
```
Obligatorios: `nombres`, `apellidos`, `cedula`, `sangre`, `correo`.

**Respuesta:** `201` con el empleado creado · `409` cédula/correo duplicado · `422` validación.

---

### `PATCH /api/empleados/:id`
Permiso: `editar_empleados`.

Actualización **parcial**. Semántica:
- Campo **ausente** del body → no se toca.
- Campo presente con `null`/`""` → se limpia (solo campos opcionales; los obligatorios devuelven `422`).
- Campo presente con valor → se actualiza.

**Respuesta:** `200` con el empleado actualizado · `404` inexistente · `409` cédula/correo de otro empleado · `422` validación.

---

### `DELETE /api/empleados/:id`
Permiso: `eliminar_empleados`.

**Baja laboral** (no borra el registro). En una transacción:
1. Fija `fechaTermino = ahora` (idempotente: si ya tenía fecha, no la sobrescribe).
2. Si el empleado tiene **usuario de acceso** asociado: lo desactiva (`activo = false`) y **revoca todas sus sesiones** (familias `REVOCADA`). Sus tokens existentes dejan de funcionar de inmediato.

**Respuesta 200:**
```json
{ "message": "Empleado dado de baja y usuario de acceso bloqueado", "usuarioBloqueado": true }
```
(`usuarioBloqueado: false` si el empleado no tenía usuario.)

---

### `POST /api/empleados/:id/foto`
Permiso: `crear_empleados` **o** `editar_empleados` (cualquiera de los dos).

Upload de foto en **multipart/form-data**, campo `foto`.

**Pipeline de procesamiento (sharp):**
1. Validación de MIME real (JPEG, PNG, WEBP) y tamaño (máx 10 MB → `413` si se excede).
2. `.rotate()` — aplica orientación EXIF antes de descartar metadatos (fotos de celular no aparecen de lado).
3. `.resize(800×800, inside, sin ampliar)` — limita el lado mayor.
4. `.webp({ quality: 80 })` — conversión + compresión. sharp **no conserva metadatos** al re-codificar: GPS, equipo, fechas etc. quedan eliminados.
5. Nombre de archivo UUID: imposible de adivinar, sin caracteres peligrosos, sin colisiones.
6. Si el empleado tenía foto anterior, el archivo viejo se elimina del disco (best-effort).

**Respuesta 200:** `{ "fotoUrl": "/uploads/empleados/<uuid>.webp" }`

Las fotos se sirven estáticamente en `GET /uploads/empleados/<archivo>` (caché 7 días). El directorio base es configurable vía `UPLOADS_DIR` (default: `<backend>/uploads/`, excluido de git).

---

## Permisos de empleados (catálogo del seed)

| Permiso | Uso |
|---|---|
| `ver_empleados` | GET lista |
| `crear_empleados` | POST registro (+ subida de foto al crear) |
| `editar_empleados` | PATCH + subida/reemplazo de foto |
| `eliminar_empleados` | DELETE (baja laboral + bloqueo de usuario) |

El catálogo fuente de verdad es `prisma/seed.ts` (`npm run db:seed`, idempotente).

## Códigos de estado adicionales

| Código | Cuándo |
|---|---|
| `413` | Foto mayor a 10 MB |
| `409` | Cédula/correo duplicado (`UniqueConstraintError`; red de seguridad P2002 del manejador global) |