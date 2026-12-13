# Checklist de seguridad — Between U & Me

Guía para **releer** cuando amplíes la web (login, pagos, admin, subidas, chatbot, etc.).  
Basada en la auditoría de salas Socket.IO (dic 2026) y en los vectores que conviene revisar siempre.

**Cómo usarla:** marca cada ítem al añadir una feature relacionada. Distingue *confirmado en código* vs *sospecha*. No hace falta rehacer teoría: comprueba rutas, handlers y lo que llega al navegador.

**Smokes de salas (CI `rooms-smoke`):** `scripts/smoke-room-security.mjs`, `scripts/smoke-room-reconnect.mjs`, más multi/whoami.

---

## Estado actual de la app (baseline)

Hoy la superficie es pequeña:

| Hay | No hay (aún) |
|-----|----------------|
| Angular SPA + Express/Socket.IO | Cuentas, login, roles, `/admin` |
| Salas en memoria + código + `deviceId` / `resumeToken` | Pagos, cupones, webhooks |
| Contenido JSON estático (juegos) | Base de datos SQL/ORM |
| Preferencias en el cliente | OTP, recuperación de contraseña |
| | Chatbot / LLM |
| | Subida de archivos de usuario |

Si añades algo de la columna derecha, **abre la sección correspondiente abajo** antes de dar por cerrado el feature.

### Controles ya puestos en salas (no romperlos)

- `resumeToken` opaco en create/join; no confiar solo en `deviceId` del cliente.
- `PublicRoomState` **sin** `hostDeviceId` ni mapa `claims` con deviceIds → solo `claimedSeatIds`.
- Códigos de sala de **6** caracteres; rate limit create/join por IP (`backend/src/rateLimit.ts`: **20**/min en `production`, **200**/min en local).
- En producción: `CORS_ORIGIN` obligatorio y ≠ `*`.
- Logs JSON de join fail / resume inválido / rate limit / “Only host”.
- Who Am I: reroll solo host; imágenes solo `/portraits/…` o `https:`.

Archivos clave: `backend/src/rooms.ts`, `backend/src/index.ts`, `frontend/src/app/core/room/`.

---

## Vectores a revisar (checklist)

### 1. IDOR / BOLA (acceso a recursos ajenos)

- [ ] Cada endpoint/evento valida **en el servidor** que el caller puede leer/modificar ese recurso (no solo ocultar botones en Angular).
- [ ] IDs en URL, body o query no bastan: hace falta sesión/token + comprobación de pertenencia.
- [ ] En salas: el state público no filtra secretos de otros asientos ni identidades de dispositivo.

**Cuando añadas:** perfiles, partidas guardadas, “mis datos”, APIs REST con `:userId` / `:roomId`.

### 2. Mass assignment

- [ ] Registro/update de perfil **no** acepta `role`, `is_admin`, `plan`, `credits`, etc. desde el body.
- [ ] Whitelist de campos permitidos en el servidor (o DTO estricto).

**Cuando añadas:** auth, suscripciones, créditos virtuales.

### 3. Rutas `/admin` (o paneles privilegiados)

- [ ] Cada ruta API admin comprueba sesión **y** rol en el servidor.
- [ ] El frontend solo oculta UI; no es la defensa.

**Cuando añadas:** panel de contenido, moderación, métricas internas.

### 4. Secretos en el frontend

- [ ] Nada de API keys privadas, `service_role`, tokens de pasarela, etc. en el bundle.
- [ ] Revisar `environment*.ts`, variables `VITE_` / `NEXT_PUBLIC_` (si las hubiera) y strings en el build.
- [ ] Solo URLs públicas (p. ej. `apiUrl`) van al cliente.

### 5. `.env` y secretos en Git

- [ ] `.env` / `.env.*` en `.gitignore` (ya).
- [ ] Tras cualquier incidente: `git log` / búsqueda histórica de claves, no solo el working tree.
- [ ] Si se filtró un secreto: rotar, no solo borrar del repo.

### 6. Precio manipulado (checkout)

- [ ] El precio final se calcula **en el servidor** (o se lee de catálogo server-side).
- [ ] No se confía en `amount` / `currency` / descuentos enviados por el cliente.

**Cuando añadas:** carrito, Stripe/PayPal, packs de pago.

### 7. Webhooks de pago

- [ ] Verificar firma del proveedor.
- [ ] Idempotencia: no dar acceso dos veces por el mismo evento.
- [ ] Confirmar el pago contra la pasarela antes de desbloquear premium/créditos.

### 8. Cupones y concurrencia

- [ ] Un cupón de un solo uso no se puede gastar N veces en paralelo.
- [ ] Transacción / lock / constraint único en BD.

### 9. Fuerza bruta (OTP, login, códigos)

- [ ] Rate limit + expiración + límite de intentos (y bloqueo progresivo si aplica).
- [ ] Códigos de sala / invitaciones: entropía suficiente + rate limit (salas: ya parcialmente cubierto).

**Cuando añadas:** email OTP, magic link, reset password.

### 10. Prompt injection (chatbot / LLM)

- [ ] El modelo no ve secretos de otros usuarios ni herramientas peligrosas sin confirmación.
- [ ] Instrucciones de sistema y datos privados no se reenvían al cliente.
- [ ] Acciones con efecto (borrar, pagar, cambiar rol) requieren confirmación humana / authz fuerte.

### 11. XSS almacenado

- [ ] Nombres, comentarios, bios: renderizar con escape (Angular `{{ }}` / bindings seguros).
- [ ] Evitar `innerHTML` / `bypassSecurityTrust*` con input de usuario.
- [ ] URLs de imagen/enlace: allowlist de esquema (`https:`, paths propios).

### 12. Subida de archivos

- [ ] Tipo real (magic bytes), tamaño, extensión; no confiar solo en `Content-Type`.
- [ ] Servir desde dominio/CDN distinto y sin ejecución (no `.html`/`.js` ejecutables en el mismo origen sensible).

### 13. Inyección SQL / consultas dinámicas

- [ ] Parámetros bindeados; sin concatenar SQL con input de usuario.
- [ ] Permisos mínimos de la cuenta de BD (no superuser para la app).

### 14. Ransomware y resiliencia (ops)

- [ ] Backups (idealmente inmutables / offsite) y **prueba de restauración**.
- [ ] MFA en paneles (GitHub, Render, Netlify, DNS, email).
- [ ] Principio de mínimo privilegio en tokens de deploy.
- [ ] Alertas de acceso anómalo donde el proveedor lo permita.

*Esto vive sobre todo fuera del repo (cuentas cloud).*

### 15. Logs y detección

- [ ] Registrar: login, cambios de rol, accesos sensibles, denegaciones de autorización, eventos de pago.
- [ ] No loguear secretos ni tokens completos.
- [ ] Haber **alguien/algo** que mire alertas (no solo logs muertos).

Salas hoy: logs básicos de authz/join; ampliar cuando haya cuentas o pagos.

---

## Cómo re-auditar en 30 minutos (ampliación típica)

1. Listar **endpoints HTTP + eventos Socket.IO** nuevos.
2. Para cada uno: ¿quién puede llamarlo? ¿qué comprueba el servidor?
3. Inspeccionar el **state/payload** que llega al cliente (¿hay IDs internos, roles, secretos de juego?).
4. Buscar en el diff: `innerHTML`, `eval`, SQL crudo, `CORS`, `*`, claves `sk_`, `service_role`, `password`.
5. Si hay dinero o privilegios: price server-side + webhook firmado + idempotencia.
6. Actualizar o añadir smoke en `scripts/` y cablearlo en CI si el riesgo es alto.
7. Si el comportamiento contradice `README.md`, **pregunta antes** de editar docs (regla del proyecto).

---

## Hallazgos históricos (referencia rápida)

Auditoría salas (dic 2026) — priorizados y remedados en código:

| ID | Tema | Severidad entonces |
|----|------|--------------------|
| H1 | Spoof de host vía `deviceId` expuesto | Crítica → `resumeToken` |
| H2 | `claims` públicos con deviceIds | Alta → `claimedSeatIds` |
| H3 | Sin rate limit en join/create | Alta → limiter |
| H4 | CORS default `*` | Media → fail-closed en prod |
| H5 | Sin logs de seguridad | Media → JSON logs |
| H6 | Código de sala 4 chars | Media → 6 chars |
| H7 | Reroll Who Am I por cualquier jugador | Baja → solo host |
| H8 | XSS residual / URLs de imagen | Baja → allowlist |

Vectores 2–3, 6–10, 12–13: **N/A** en esa fecha (no había feature).

---

## Enlaces útiles del repo

- API salas: `backend/src/index.ts`, `backend/src/rooms.ts`
- Cliente salas: `frontend/src/app/core/room/`
- Smoke seguridad: `scripts/smoke-room-security.mjs`
- QA funcional exhaustivo: `docs/qa/exhaustive-qa-suite.md`
- Mapa para agentes: `AGENTS.md`
