# Contrato de API — Usuarios

Base: `http://localhost:4000/api` · Todas las rutas requieren `Authorization: Bearer <accessToken>` y el permiso indicado.

## Política de datos: "eliminar" usuario = desactivar

No existe borrado físico de usuarios. Con el crecimiento del sistema, más tablas se vincularán al usuario (auditoría, inventario, servicios…), de modo que eliminarlo rompería la integridad referencial histórica. El `DELETE` existe como comodidad de API y **equivale exactamente a desactivar** (`activo = false` + revocación de sesiones). El registro se conserva siempre.

## Endpoints

### `GET /api/usuarios`
Permiso: `ver_usuarios`.

Lista usuarios ordenados por el servidor: **activos primero**, luego alfabético por username. Cada elemento (forma "plana", sin `passwordHash`):

```json
{
  "id": 1,
  "username": "Connor2431",
  "rol": "Admin" | null,
  "activo": true,
  "createdAt": "2026-12-26T...",
  "empleado": { "id": 1, "nombres": "...", "apellidos": "...", "cedula": "..." } | null,
  "permisos": ["ver_empleados", "crear_empleados"]
}
```

---

### `POST /api/usuarios`
Permiso: `crear_usuarios`.

**Request:**
```json
{ "username": "ana.garcia", "password": "secreta123", "rol": "Coordinador", "empleadoId": 5 }
```
- `username`: obligatorio, 4–50 caracteres. **Inmutable por diseño fuera de esta sección administrativa** (no hay self-service; ver decisión de Paso 2).
- `password`: obligatorio, 5–100 caracteres (se hashea con bcrypt, rounds 10).
- `empleadoId`: obligatorio. El empleado debe existir y **no puede tener ya un usuario** (relación 1:1).
- `rol`: opcional (texto libre ≤ 50; los roles son solo conveniencia de UI, no autorización).

**Respuesta:** `201` con el usuario creado (forma plana) · `404` empleado inexistente · `409` username duplicado o el empleado ya tiene usuario · `422` validación.

---

### `PATCH /api/usuarios/:id`
Permiso: `editar_usuarios`.

Actualización **parcial** (misma semántica que empleados): campo ausente → no se toca; presente → se actualiza.

- `username`: 4–50 caracteres tras trim; `409` si pertenece a otro usuario.
- `password`: 5–100 caracteres. **Cambiar la contraseña revoca todas las sesiones del usuario** (`REVOCADA`): deberá reiniciar sesión en todos sus dispositivos. Es la respuesta a un posible compromiso de acceso (cambio usuario+contraseña desde la parte administrativa; no existe "reset de contraseña" para usuarios).
- `rol`: `null`/`""` lo limpia.
- `activo`: **no** se maneja aquí (ruta propia abajo).

**Respuesta:** `200` con el usuario actualizado (forma plana) · `404` · `409` username en uso · `422` validación.

---

### `PATCH /api/usuarios/:id/activo`
Permiso: `desactivar_usuarios`.

**Request:** `{ "activo": true | false }` (boolean obligatorio, si no `422`).

- `false` → desactiva y **revoca todas sus sesiones** al instante (los tokens existentes dejan de funcionar).
- `true` → reactiva el login. Las sesiones revocadas quedan como histórico; el usuario vuelve a entrar con login fresco.

Idempotente. **Respuesta 200:** `{ "message": "...", "sesionesRevocadas": boolean }`

---

### `DELETE /api/usuarios/:id`
Permiso: `eliminar_usuarios`.

**Equivale a desactivar** (`activo = false` + revocación de sesiones). No borra el registro (política de integridad de datos, ver arriba). **Respuesta 200:** `{ "message": "...", "sesionesRevocadas": boolean }` · `404`.

---

### `GET /api/permisos`
Permiso: cualquiera de `ver_usuarios`, `crear_usuarios`, `editar_usuarios` (catálogo compartido: la UI de cualquier módulo se construye a partir de él, dirigida por datos — nada de permisos hardcodeados en el cliente).

**Respuesta 200:** array del catálogo completo, ordenado por categoría y nombre:
```json
[{ "id": 1, "nombre": "ver_empleados", "descripcion": "...", "categoria": "Empleados" }]
```
`categoria` es nullable (permisos futuros pueden definirla o no). El seed (`prisma/seed.ts`) es la fuente de verdad del catálogo.

---

### `PUT /api/usuarios/:id/permisos`
Permiso: `editar_usuarios`.

**Reemplazo completo** del conjunto de permisos del usuario (idempotente):
```json
{ "permisos": ["ver_empleados", "ver_usuarios"] }
```
- Nombres duplicados se normalizan; lista vacía `[]` deja al usuario sin permisos.
- `422` si algún nombre no existe en el catálogo (no se toca nada: validación previa + transacción).

**Respuesta 200:** `{ "permisos": ["..."] }` (normalizado y ordenado) · `404` usuario inexistente.

---

## Permisos de usuarios (catálogo del seed)

| Permiso | Uso |
|---|---|
| `ver_usuarios` | GET lista + lectura del catálogo |
| `crear_usuarios` | POST creación (+ lectura del catálogo) |
| `editar_usuarios` | PATCH de perfil + PUT de permisos (+ lectura del catálogo) |
| `desactivar_usuarios` | PATCH activar/desactivar |
| `eliminar_usuarios` | DELETE (= desactivación; sin efecto adicional por diseño) |

## Códigos de estado

Los mismos de la convención global (ver `AUTH-API.md` §4): `401` sin/expirado token · `403` sin permiso · `404` recurso inexistente · `409` unicidad (username / empleado ya con usuario) · `422` validación.

## Pruebas

```bash
cd bpweb-backend && npm test   # incluye usuario.service.test.ts (16 tests)
```