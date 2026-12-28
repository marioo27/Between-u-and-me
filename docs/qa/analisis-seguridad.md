---
name: Análisis de seguridad
overview: "Sub-análisis de seguridad de Between U & Me, solo informe. Revisar como un atacante, en local, sin exploits ni tocar infra live. Se puede correr solo seguridad o dentro del plan completo."
todos:
  - id: s-baseline
    content: Revalidar superficie actual (salas, tokens, rutas, secretos, CORS)
    status: pending
  - id: s-access
    content: "Acceso, permisos y datos de otros: IDOR, host, /admin, acciones sensibles"
    status: pending
  - id: s-checklist
    content: Cruzar docs/security/security-review-checklist.md; PASA/FALLA/NO APLICA
    status: pending
  - id: s-report
    content: Informe de seguridad solo-lectura; cero código; cero exploits
    status: pending
isProject: true
---

# Análisis de seguridad — Between U & Me (solo informe)

Copia canónica para re-ejecutar. Padre: [`exhaustive-qa-suite.md`](exhaustive-qa-suite.md). Checklist vivo: [`docs/security/security-review-checklist.md`](../security/security-review-checklist.md).

## Cómo pedirlo

- «Corre el análisis de seguridad» / «solo seguridad» → **solo este archivo**
- «Corre el plan de QA exhaustivo» → entra en el modo **TODO** del padre

Siempre: revisión de código + comportamiento **en local** (smokes locales). **Navegador del IDE: sí abre la URL pública** `https://between-u-and-me.netlify.app` para ver lo que ve un visitante (pantallas, datos expuestos en UI). Los intentos de romper permisos, smokes y pruebas de API van **solo contra local** (`:4200` / `:3000`). **Cero código / cero commits / cero docs** hasta que Mario apruebe arreglos.

No hace falta recorrer estética, portraits ni viewports 360–1440, salvo que un fallo de seguridad se manifieste en UI (p. ej. un secreto pintado en pantalla).

## Arranque mínimo de esta pasada

1. Leer este archivo y el checklist de seguridad del repo.
2. Inventariar superficie real: rutas Angular, endpoints HTTP, eventos Socket.IO, qué llega al cliente.
3. Abrir en el navegador del IDE la URL pública `https://between-u-and-me.netlify.app` y mirar como visitante. Backend local `:3000` si se van a observar respuestas o correr smokes. Frontend local `:4200` si hay que ver qué expone el cliente de esta máquina.
4. Revalidar la baseline: si ya hay login, admin, pagos o uploads, los **NO APLICA** dejan de serlo.

## Reglas

Mirar como un **atacante** que intenta romperlo. Nada de «en general está bien».

- Si un criterio no aplica: **NO APLICA** y seguir. No saltárselo en silencio.
- Cada punto: **PASA**, **FALLA** o **NO APLICA**; **dónde** (archivo, ruta, evento); **gravedad**; **evidencia**; **cómo se arreglaría exactamente**.
- Informe: fallos más graves primero.
- **Sí** abrir la URL pública en el navegador y recorrerla como un usuario normal.
- **No** atacar producción (`onrender.com`, Netlify): nada de escaneos, fuerza bruta, manipular IDs ajenos ni payloads contra el sitio publicado. **No** tocar infra live. **No** escribir exploits, payloads de abuso ni PoCs ofensivos.
- Si algo no se puede comprobar sin un ataque, documentar la sospecha y qué habría que verificar, sin ejecutarlo.
- Smokes locales ya existentes (`scripts/smoke-room-security.mjs` y similares) se pueden ejecutar en local.
- Un FALLA se describe con impacto y arreglo (p. ej. «el evento X no comprueba host en `rooms.ts`»), sin receta de abuso.

### Formato de cada hallazgo

```
- Criterio: …
- Resultado: PASA | FALLA | NO APLICA
- Dónde: archivo / ruta / evento Socket.IO
- Gravedad: crítica | alta | media | baja | n/a
- Evidencia: código, respuesta local, smoke o comportamiento observado
- Arreglo exacto: qué cambiar (propuesta; no implementar en esta pasada)
```

---

## Superficie a revalidar

Típica hoy (confirmar en código en cada pasada): Angular SPA + Express/Socket.IO, salas en memoria, código + `deviceId` / `resumeToken`, JSON estático, sin cuentas.

Archivos clave: `backend/src/rooms.ts`, `backend/src/index.ts`, `backend/src/rateLimit.ts`, `frontend/src/app/core/room/`, `frontend/src/environments/`.

---

## 7. Acceso, permisos y datos de otros

Texto del pedido de revisión (redacción original; cubrir el sentido aunque la frase esté cortada):

- **IDOR:** cambiar el ID en la URL por el de otro usuario no debe mostrar sus datos. El servidor comprueba que el recurso es de quien lo pide, no solo que está logueado. En esta app, mapear a lo que exista: código de sala, asiento, `deviceId`, `resumeToken`, estado de partida. Un cliente no debe leer secretos de otro asiento (palabra de Impostor, rol, claims ajenos) ni actuar como otro dispositivo.
- **Registro como admin:** registrarse enviando `role: admin` o similar no debe dar privilegios. El rol lo asigna el servidor, nunca el cliente. Si no hay registro ni roles: **NO APLICA**, y comprobar igual que el cliente no puede autoproclamarse **host** ni forzar acciones de host.
- **Rutas `/admin` y equivalentes** sin sesión o con sesión normal deben dar 401/403 en el servidor. Esconder el botón no es seguridad. Si no hay `/admin`: **NO APLICA** a esa ruta, y listar cualquier ruta o evento privilegiado que sí exista (start, reroll, kick, rename de sala, etc.).
- **Cada acción sensible comprueba permiso** en el servidor: solo el caller autorizado (p. ej. host con `resumeToken` válido) puede mutar lobby, empezar, revelar, echar, reordenar o cambiar el juego. Ocultar el control en Angular no cuenta.

---

## Cruce con el checklist del repo

Recorrer **todos** los vectores de [`docs/security/security-review-checklist.md`](../security/security-review-checklist.md), aunque no estén repetidos arriba:

1. IDOR / BOLA
2. Mass assignment
3. Rutas `/admin`
4. Secretos en el frontend
5. `.env` y secretos en Git (working tree; no hace falta historia salvo incidente)
6. Precio manipulado
7. Webhooks de pago
8. Cupones y concurrencia
9. Fuerza bruta (OTP, login, códigos de sala)
10. Prompt injection
11. XSS almacenado
12. Subida de archivos
13. Inyección SQL
14. Ransomware y resiliencia (ops: **NO APLICA** a código; anotar si no se puede ver desde el repo)
15. Logs y detección

Lo que no exista (pagos, SQL, uploads, chatbot, cuentas) se marca **NO APLICA**. Comprobar también: state público de sala sin `hostDeviceId` ni deviceIds en claims; CORS; rate limit create/join; allowlist de URLs de imagen; i18n/nombres de jugador escapados.

---

## Cierre

- Fallos ordenados por gravedad (crítica → baja).
- Qué es NO APLICA hoy y qué habría que reabrir si se añade login, pagos, admin o uploads.
- Recomendaciones de arreglo exactas, sin implementar.

## Entregable

Informe solo de seguridad. Nada de «en general está bien». Cero código hasta que Mario confirme qué se toca.
