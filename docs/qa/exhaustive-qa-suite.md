---
name: Exhaustive QA Suite
overview: "Plan maestro de QA solo-informe. Modos: TODO (funcional + estética + seguridad), solo estética (E1 actual / E2 mejoras / ambas), solo seguridad. Navegador del IDE: sí abre la URL pública https://between-u-and-me.netlify.app y también local :4200. API de pruebas locales :3000. Cero código hasta que Mario apruebe."
todos:
  - id: a-startup
    content: Arrancar y verificar backend :3000 (/api/health) + frontend :4200
    status: pending
  - id: b-rooms-1-5
    content: "Salas escalera N=1→5: NHIE, Impostor, Who Am I, hub; blank screens"
    status: pending
  - id: c-test-suite
    content: Correr Vitest/npm test + smoke rooms + tests backend si existen
    status: pending
  - id: d-docs
    content: Comparar README/AGENTS/reglas vs código; listar gaps sin editar docs
    status: pending
  - id: e-ui-aesthetics
    content: Auditar cajas, dropdowns, pop-ups desktop + móvil (+ N=5)
    status: pending
  - id: f-portraits
    content: "QA portraits: bordes, cortes, faltantes, grupos, baja calidad vs bancos"
    status: pending
  - id: g-blank-screens
    content: Verificar ninguna pantalla en blanco en smoke/locales/salas
    status: pending
  - id: h-extras
    content: "Extras: bancos sync, setup list, reconnect, i18n mid-flow, consolas"
    status: pending
  - id: i-browser-visual
    content: "Navegador IDE: abrir URL pública Netlify + local :4200; salas 1-5; visual UI/portraits/blank"
    status: pending
  - id: j-full-app-qa
    content: Prueba exhaustiva de TODA la funcionalidad de la app
    status: pending
  - id: k-recommendations
    content: "Recomendaciones priorizadas del bloque funcional"
    status: pending
  - id: l-aesthetic-e1
    content: "Estética E1: revisar lo actual (analisis-estetica.md)"
    status: pending
  - id: l-aesthetic-e2
    content: "Estética E2: sugerir mejoras (analisis-estetica.md)"
    status: pending
  - id: m-security-review
    content: "Seguridad: analisis-seguridad.md + checklist del repo"
    status: pending
  - id: report
    content: Informe del modo pedido; solo-lectura; cero código
    status: pending
isProject: true
---

# Plan exhaustivo de QA — Between U & Me (solo informe)

Copia canónica en el repo para **re-ejecutar** (`docs/qa/`; `.cursor/` está en `.gitignore`). Origen: plan Cursor `exhaustive_qa_suite_4ffabd22` (dic 2026). Los todos arriba van en `pending` en cada nueva pasada.

Este archivo es el **índice**. Los sub-análisis viven aparte para poder correrlos solos:

| Pieza | Archivo | Qué cubre |
|-------|---------|-----------|
| Funcional (a–k) | este archivo | Arranque, salas, tests, docs, portraits, blank, flujos |
| Estética | [`analisis-estetica.md`](analisis-estetica.md) | **E1** revisar lo actual · **E2** sugerir mejoras |
| Seguridad | [`analisis-seguridad.md`](analisis-seguridad.md) | Acceso, permisos, checklist del repo |

## Modos: qué correr

Si Mario no dice modo, el default es **TODO**.

| Pedido (ejemplos) | Modo | Qué leer y ejecutar | Qué no hacer |
|-------------------|------|---------------------|--------------|
| «Ejecuta el plan de QA exhaustivo» / «corre todo» | **TODO** | (a)→(k) de este archivo + E1 + E2 + seguridad | Nada del alcance; sigue siendo solo informe |
| «Solo estética» / «análisis de estética» | **ESTÉTICA** | [`analisis-estetica.md`](analisis-estetica.md) entero (E1 luego E2) | No (a–k) completo, no seguridad |
| «Solo revisión de estética actual» / «E1» | **ESTÉTICA-E1** | Solo **E1** de estética | No E2 (no rediseño), no seguridad, no (a–k) |
| «Sugiere mejoras de estética» / «E2» | **ESTÉTICA-E2** | **E2**; si no hay E1 reciente, E1 primero | No implementar, no seguridad |
| «Solo seguridad» / «análisis de seguridad» | **SEGURIDAD** | [`analisis-seguridad.md`](analisis-seguridad.md) | No estética, no (a–k) salvo lo mínimo para observar la API local |

Opcional en cualquier modo: «solo informe» (por defecto) o «después del informe, propone fixes» (siguen siendo propuestas; no implementar hasta OK).

## Cómo re-ejecutar (el agente)

1. Leer **este archivo** y elegir modo según la tabla. Si el modo no está claro, preguntar.
2. Leer **solo** los archivos del modo (en TODO: este + estética + seguridad).
3. Resetear mentalmente los todos del modo a pendiente.
4. **Navegador del IDE: sí abre la URL pública** `https://between-u-and-me.netlify.app` (la web publicada). También abre local `http://localhost:4200` + API `http://localhost:3000` para revisar el código de esta máquina. Estética y TODO: recorrer ambas. Seguridad: código + local; en la URL pública solo mirar como un visitante (nada de ataques ni escaneos contra Render/Netlify).
5. **Cero código / cero commits / cero docs** hasta aprobación explícita de arreglos.

Supersede el Hybrid QA del viernes 4 dic. El plan sigue siendo **solo-informe hasta que Mario apruebe**.

---

# Bloque funcional (a–k)

Solo en modo **TODO**. En modos ESTÉTICA o SEGURIDAD no recorrer esta escalera, salvo el arranque mínimo que pida el sub-análisis.

## (a) Arranque backend y frontend

1. Backend: `npm run dev` en [`backend/`](../../backend/) → `:3000`; `GET /api/health` OK.
2. Frontend: `npm start` en [`frontend/`](../../frontend/) → `:4200`; splash/home cargan.
3. Verificar que [`environment.ts`](../../frontend/src/environments/environment.ts) apunta a API local; CORS no bloquea.
4. Anotar tiempos de arranque, errores en consola/terminal, reinicios necesarios.

## (b) Salas con 1 → 5 usuarios simultáneos

Escalar **sin saltar** N. Cada usuario = pestaña/sesión con `deviceId` propio.

- **N=1 (A):** crear sala, lobby solo, start NHIE; Impostor/WhoAmI con seats un device; leave; UI host.
- **N=2 (A+B):** join por código; sync estado; NHIE misma frase; claims; leave de B.
- **N=3 (A+B+C):** Impostor realista; 3 claims; reveal sync; layout.
- **N=4 (A–D):** más seats/claims; scroll/chips; un guest sale, resto sigue.
- **N=5 (A–E):** checklist completo; host disconnect → ¿nuevo host?; estética llena.

Por juego en cada N aplicable: NHIE, Impostor, Who Am I, Hub (código inválido / sin game / waking). Cubrir también salas de juegos posteriores si existen (p. ej. cantante, draft). En cada escalón anotar regresiones N−1→N y **pantallas en blanco** en cualquier sesión.

## (c) Suite de tests completa

No hay JUnit: usar el framework del repo.

1. Frontend: `npm test` (Vitest) en [`frontend/`](../../frontend/).
2. Smoke rooms: script tipo `smoke-whoami-rooms.mts` / equivalente documentado.
3. Backend: scripts `test`/`check` si existen en [`backend/package.json`](../../backend/package.json).
4. Informe: pass/fail, suites rotas, skips, duración.

## (d) Exactitud de documentación

Comparar [`README.md`](../../README.md), [`AGENTS.md`](../../AGENTS.md) y reglas con la realidad del código:

- URLs API prod (`environment.prod.ts` → Render), Netlify publish, health, CORS, i18n ES+EN, player-setup-list.
- Anotar contradicciones **sin editar docs** (regla del repo: pedir confirmación antes).

## (e) Estética UI — cajas, dropdowns, pop-ups

Smoke visual del bloque funcional (el criterio fino está en E1):

Recorrer splash, home, menú, i18n ES/EN, juegos locales y en sala, y el resto de rutas de `app.routes.ts`:

- Cada caja/panel, select/dropdown, modal/pop-up: visible, alineado, sin overflow, cerrado/abierto correcto, z-index, foco.
- Desktop + viewport estrecho; repetir con sala N=5.

## (f) Calidad de portraits (Who Am I)

Auditar portraits bajo buckets (musica, streamers, tiktokers, deporte, actores, redes, otros, ficcion) vs bancos `whoami-es`/`whoami-en`:

- Sin bordes (blanco/negro/cualquier marco).
- Sin caras cortadas; sin foto faltante; sin varias personas; sin baja calidad / letterbox / grupos.
- Cruzar reglas `WHOAMI_PORTRAIT_RULES` si existen. Listar fallos por archivo/bucket.

## (g) Pantallas en blanco

En smoke, juegos locales y **cada N=1…5**: ninguna sesión se queda en blanco al crear/join/start/next/claim/reveal/leave/disconnect/idioma. Capturar URL + acción + consola si ocurre.

## (h) Extra vs plan del viernes

Más allá del Hybrid QA viejo:

- Consistencia bancos front+back (conteo ~portraits).
- Sync rename/reorder/remove host-only en player-setup-list. Tras quitar, Deshacer restaura el mismo índice unos segundos.
- Reconnect / refresh mid-game.
- Cambio ES↔EN mid-flow.
- Rutas rotas / deep links.
- Consola: errores Socket.IO, 404 de imágenes, uncaught exceptions.
- Health + CORS headers.
- (Opcional lectura) logs Render ya conocidos — **sin** tocar infra live.

## (i) Pruebas en navegador propio del ejecutor

Usar el **navegador del IDE**. **Sí abre la URL pública** `https://between-u-and-me.netlify.app`. También abre local `http://localhost:4200`.

1. Abrir la URL pública y recorrer splash, home, menú, cambio ES/EN, como un cliente que entra por primera vez.
2. Abrir también `http://localhost:4200` y repetir lo mismo sobre el código local.
3. Crear y unirse a salas con **1 a 5 usuarios**, N=1 → 5 sin saltar (escalera de salas en **local**, para no cargar el API público).
4. Interactuar con los juegos en sala y en local (todos los de `app.routes.ts`).
5. Verificar: ninguna pantalla en blanco; portraits correctos; UI usable. Si pública y local no coinciden, anotarlo.
6. En modo TODO, los viewports 360→1440 y el criterio estético fino se completan en E1; aquí no sustituyen a E1.
7. Anotar hallazgos con captura/descripción, URL (pública o local), N de usuarios y juego. Solo-informe.

## (j) Prueba exhaustiva de TODA la funcionalidad

1. **Funcionalidad completa:** splash → home → menú → juegos locales → hub de salas → create/join → lobbies → partidas → leave/disconnect; botones, formularios, drag-and-drop, claims/reveals, next/start, ES/EN, personalización, créditos, aleatorio, nombres, cantante, draft, 404. Cada juego de punta a punta.
2. Anotar fallos con pantalla, acción y resultado. Solo-informe.
3. La estética completa **no** se cierra aquí: va a E1/E2.

## (k) Recomendaciones priorizadas (funcional)

Mejoras del bloque funcional, prioridad alta / media / baja:

- Funcionalidad / UX de flujo
- Código (bugs estructurales, patrones, deuda técnica)
- Limpieza de código
- Docs, i18n, ops local

Estética y seguridad llevan sus propias recomendaciones en E2 y en el informe de seguridad. En modo TODO, el informe final las junta sin mezclar evidencias.

No implementar hasta que Mario apruebe.

---

# Entregable según modo

Informe único del modo pedido, sin diffs:

- **TODO:** fallos graves primero; (a)–(k); E1; E2; seguridad; recomendaciones agrupadas.
- **ESTÉTICA:** resumen y 5 fallos más graves; E1 y E2 en bloques separados; arreglos de E2 por impacto; si el look es genérico, 2–3 direcciones.
- **ESTÉTICA-E1:** resumen, 5 fallos y estado actual. Sin rediseño.
- **ESTÉTICA-E2:** solo propuestas (con E1 previa si hacía falta).
- **SEGURIDAD:** solo el informe de [`analisis-seguridad.md`](analisis-seguridad.md).

Nada de «en general está bien». Cero código hasta que Mario confirme qué se toca.
