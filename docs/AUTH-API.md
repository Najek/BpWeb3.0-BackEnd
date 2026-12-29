# Contrato de API — Autenticación, Sesiones y Permisos

Sistema de gestión interna **Buenas Prácticas** · Backend: Express 5 + Prisma (MySQL) · Clientes: web (Next.js) y app móvil (futuro).

---

## 1. Arquitectura de autenticación

El sistema usa **doble token**:

| Token | Tipo | Vida | Dónde se guarda (cliente) | Dónde se registra (servidor) |
|---|---|---|---|---|
| **Access token** | JWT firmado (HS256) | 15 min (configurable) | Memoria / localStorage | **Nunca** (stateless, se verifica por firma) |
| **Refresh token** | Aleatorio criptográfico (96 hex) | 14 días (configurable) | localStorage (web) / almacenamiento seguro (móvil) | Solo su **hash SHA-256**, en la tabla `Session` |

### Payload del JWT
El access token lleva **únicamente** `{ sub: <id del usuario> }`. Los permisos **no** viajan en el token: se resuelven desde la base de datos en cada request. Consecuencias de diseño:

- Un cambio de permiso surte efecto **de inmediato** (no hay que esperar a que expire el JWT).
- Desactivar un usuario (`activo = false`) corta al instante todas sus sesiones.

### Rotación de refresh tokens y detección de reuso
Cada refresh token pertenece a una **familia** (`familyId`). Al usarlo:

1. La fila presentada pasa a estado `ROTADA` (queda como registro histórico).
2. Se crea una nueva fila `ACTIVA` con el **mismo** `familyId` y un token nuevo.
3. Si alguien presenta un token ya `ROTADA`, se asume **robo** y se revoca **toda la familia** (`REVOCADA`). El atacante y la víctima quedan expulsados; nadie puede seguir usando esa cadena.

Estados de una sesión: `ACTIVA` → `ROTADA` (al rotar) o `REVOCADA` (logout, expiración, detección de reuso).

Un usuario puede tener **N sesiones simultáneas** (web + app móvil son universos de usuarios distintos; el dueño de empresa puede tener dos cuentas). No hay límite de sesiones por usuario.

---

## 2. Variables de entorno (`.env`)

| Variable | Default | Descripción |
|---|---|---|
| `DATABASE_URL` | — | Conexión MySQL (requerida, fail-fast si falta) |
| `JWT_SECRET` | — | Secreto de firma del JWT. **Obligatorio**; el servidor no arranca sin él. Usar ≥ 32 bytes aleatorios. |
| `CORS_ORIGINS` | `http://localhost:3000` | Orígenes permitidos, separados por coma |
| `ACCESS_TOKEN_TTL_SECONDS` | `900` | Vida del access token |
| `REFRESH_TOKEN_TTL_DAYS` | `14` | Vida del refresh token |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Ventana del rate limiting de login |
| `LOGIN_RATE_LIMIT_MAX` | `10` | Intentos de login por ventana e IP |
| `PORT` | `4000` | Puerto del servidor |

---

## 3. Endpoints

Base: `http://localhost:4000/api`

### `POST /api/auth/login`
Autentica credenciales y abre una familia de sesiones.

- **Rate limiting:** máx. 10 intentos / 15 min por IP → `429` al exceder.
- **Header opcional:** `X-Plataforma: web | app` (se registra en la sesión; default `web`).

**Request**
```json
{ "username": "Connor2431", "password": "12345" }
```

**Respuesta 200**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<96 hex>",
  "user": { "id": 1, "username": "Connor2431", "permisos": ["ver_empleados", "crear_empleados"] }
}
```

**Errores:** `401` credenciales inválidas (mensaje único, no revela si el usuario existe) · `422` validación de campos · `429` rate limit.

---

### `POST /api/auth/refresh`
Rota el refresh token y emite un access token nuevo.

**Request**
```json
{ "refreshToken": "<96 hex>" }
```

**Respuesta 200**
```json
{ "accessToken": "<jwt nuevo>", "refreshToken": "<96 hex nuevo>" }
```

**Errores:** `401` con mensaje según el caso: `Sesión inválida` (no existe) · `Sesión revocada` (logout/baja) · `Sesión expirada` · `Sesión comprometida: se cerró la sesión en todos los dispositivos` (reuso detectado → familia revocada).

---

### `POST /api/auth/logout`
Revoca **toda la familia** del refresh token presentado. Idempotente y sin filtrar información: responde `204` siempre, exista o no el token.

**Request**
```json
{ "refreshToken": "<96 hex>" }
```

---

### `GET /api/auth/me`
Perfil del usuario autenticado. Requiere `Authorization: Bearer <accessToken>`.

**Respuesta 200**
```json
{
  "id": 1,
  "username": "Connor2431",
  "activo": true,
  "empleado": { "...": "datos del empleado vinculado" },
  "permisos": ["ver_empleados", "crear_empleados"]
}
```

---

### `GET /api/empleados`
Requiere access token + permiso **`ver_empleados`**.

### `POST /api/empleados`
Requiere access token + permiso **`crear_empleados`**. Validación con express-validator.

**Errores:** `401` sin/expirado token · `403` sin permiso · `409` cédula o correo duplicado · `422` validación.

---

## 4. Códigos de estado — convención global

| Código | Cuándo |
|---|---|
| `200/201/204` | Éxito |
| `401` | Token ausente, inválido, expirado, cuenta inactiva, credenciales erradas, sesión revocada/comprometida |
| `403` | Autenticado pero sin el permiso requerido |
| `404` | Recurso/ruta de API inexistente |
| `422` | Validación de campos: `{ "message": "Errores de validación", "errors": [{ "param": "campo", "mensaje": "..." }] }` |
| `429` | Rate limit de login excedido |
| `500` | Error interno. **Nunca** filtra detalles: `{ "message": "Error interno del servidor" }` (el detalle va al log del servidor) |

Todas las respuestas de error son JSON con forma `{ "message": "..." }` (y `errors` adicionalmente en los `422`).

---

## 5. Modelo de permisos (granular por usuario)

Tablas: `Usuario` ↔ `PermisoUsuario` (N:M) ↔ `Permiso`.

- Cada función del sistema tendrá su propio permiso con nombre estable en `snake_case` (ej: `ver_empleados`, `crear_empleados`, futuros: `ver_inventario`, `ajustar_inventario`, `ver_servicios`, ...).
- La autorización es **por usuario**, no por rol: dos personas con el mismo cargo pueden tener permisos distintos (novato vs. veterano).
- Regla de oro para nuevos endpoints: `requireAuth` → `requirePermiso("<nombre>")` → controlador. El nombre del permiso debe documentarse aquí al crearse.

---

## 6. Recomendaciones para clientes

### Web (Next.js)
- Ya implementado en `src/utils/apiClient.ts`: interceptor que adjunta el token, refresh automático con *single-flight* ante 401, y redirect a `/login` si la familia muere.
- Los tokens viven en `localStorage` (decisión tomada por simplicidad del sistema híbrido). Riesgo conocido: XSS. Mitigaciones: validación estricta de entradas, sin `dangerouslySetInnerHTML`, CSP cuando se despliegue.

### App móvil (futuro)
- Guardar tokens en almacenamiento seguro del sistema (Keystore / Keychain), **nunca** en preferencias en claro.
- Enviar header `X-Plataforma: app` para trazabilidad en la tabla `Session`.
- Ante `401 "Sesión comprometida"`: la app debe forzar re-login y mostrar un mensaje claro al usuario.

---

## 7. Pruebas

```bash
# Backend (52 tests: auth.service, auth.middleware, empleado.service x2, usuario.service)
cd bpweb-backend && npm test

# Frontend (15 tests: páginas de empleados y usuarios + control de permisos)
cd bpweb-frontend && npm test
```

Smoke test manual del flujo completo (login → refresh → reuso → logout) disponible contra la DB de desarrollo con el usuario de prueba.