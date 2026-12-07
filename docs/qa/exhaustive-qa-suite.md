---
name: Exhaustive QA Suite
overview: "Plan de QA exhaustivo solo-informe (local :4200 + :3000 + navegador propio del ejecutor): arranque, salas N=1→5, suite de tests, docs, estética UI, calidad de portraits, pantallas en blanco, pruebas visuales en navegador, prueba exhaustiva de toda la funcionalidad y estética de la app, recomendaciones priorizadas, y comprobaciones extra respecto al plan del viernes 4 de diciembre. Cero cambios de código hasta que Daniel apruebe y pida ejecutar."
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
    content: "Navegador propio: navegar app, salas 1-5, juegos, verificar visual UI/portraits/blank en desktop y móvil"
    status: pending
  - id: j-full-app-qa
    content: Prueba exhaustiva de TODA la funcionalidad y TODA la estética de la app
    status: pending
  - id: k-recommendations
    content: "Recomendaciones priorizadas: funcionalidad, código, limpieza, estética y otros"
    status: pending
  - id: report
    content: Informe detallado solo-lectura; cero código
    status: pending
isProject: true
---

# Plan exhaustivo de QA — Between U & Me (solo informe)

Copia canónica en el repo para **re-ejecutar** (`docs/qa/`; `.cursor/` está en `.gitignore`). Origen: plan Cursor `exhaustive_qa_suite_4ffabd22` (dic 2026). Los todos arriba van en `pending` en cada nueva pasada.

## Cómo re-ejecutar

Di al agente algo como:

- «Ejecuta el plan de QA exhaustivo» / «Corre `docs/qa/exhaustive-qa-suite.md`»
- Opcional: «solo informe» (por defecto) o «después del informe, propone fixes»

El agente debe:

1. Leer este archivo completo.
2. Resetear mentalmente los todos a pendiente y recorrer **(a)→(k)** + entregable.
3. Target local: UI `http://localhost:4200` + API `http://localhost:3000`, más **navegador propio**.
4. **Cero código / cero commits / cero docs** en la pasada de informe, hasta aprobación explícita de arreglos.

Supersede el Hybrid QA del viernes 4 dic. El plan sigue siendo **solo-informe hasta que Daniel apruebe**.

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

Por juego en cada N aplicable: NHIE, Impostor, Who Am I, Hub (código inválido / sin game / waking). En cada escalón anotar regresiones N−1→N y **pantallas en blanco** en cualquier sesión.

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

Recorrer splash, home, menú, i18n ES/EN, NHIE/Impostor/WhoAmI local y en sala:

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
- Sync rename/reorder/remove host-only en player-setup-list.
- Reconnect / refresh mid-game.
- Cambio ES↔EN mid-flow.
- Rutas rotas / deep links.
- Consola: errores Socket.IO, 404 de imágenes, uncaught exceptions.
- Health + CORS headers.
- (Opcional lectura) logs Render ya conocidos — **sin** tocar infra live.

## (i) Pruebas en navegador propio del ejecutor

Además de las pruebas locales en `:4200` y `:3000`, el ejecutor **debe usar su propio navegador** (herramientas de browser del agente) para:

1. **Navegar** a la aplicación en `http://localhost:4200` (splash, home, menú, cambio ES/EN).
2. **Crear y unirse a salas** con **1 a 5 usuarios simultáneos** (varias pestañas/sesiones con `deviceId` distinto), escalando N=1 → 2 → 3 → 4 → 5 sin saltar.
3. **Interactuar con los juegos** en sala y en modo local: NHIE, Impostor y Who Am I (lobby, start, next, claims, reveal, leave según aplique).
4. **Verificar visualmente** en el navegador:
   - que **no hay pantallas en blanco** para ningún usuario en ningún paso;
   - que los **portraits** se ven bien (sin bordes, sin caras cortadas, sin faltantes, sin varias personas, sin baja calidad);
   - que la **UI** (cajas, desplegables, pop-ups) funciona y se renderiza correctamente en **desktop** y en **viewport móvil**.
5. Anotar hallazgos con captura/descripción, URL, N de usuarios y juego afectado. Esta pasada es **solo-informe**; no corregir código hasta aprobación explícita.

## (j) Prueba exhaustiva de TODA la funcionalidad y TODA la estética

Además de las secciones anteriores, el ejecutor debe recorrer de forma exhaustiva:

1. **Funcionalidad completa:** todos los flujos de la app (splash → home → menú → juegos locales → hub de salas → create/join → lobbies → partidas → leave/disconnect), todos los botones, formularios, inputs, toggles, drag-and-drop de jugadores, claims/reveals, next/start, cambio de idioma ES/EN, y transiciones entre pantallas. Cubrir NHIE, Impostor y Who Am I de punta a punta (juegos completos, no solo smoke).
2. **Estética completa:** colores, tipografía, espaciados, alineaciones, jerarquía visual, estados hover/focus/disabled, y comportamiento **responsive** (desktop + viewport móvil) en cada pantalla relevante.
3. Anotar cualquier fallo, inconsistencia o regresión con pantalla, acción y resultado observado. Solo-informe; sin tocar código.

## (k) Recomendaciones priorizadas

El ejecutor debe proponer mejoras concretas detectadas durante la pasada y listarlas en el informe final con **prioridad** (alta / media / baja), agrupadas al menos en:

- Funcionalidad / UX
- Código (bugs estructurales, patrones, deuda técnica)
- Limpieza de código (duplicación, dead code, naming, estructura)
- Estética / diseño
- Cualquier otro aspecto relevante (docs, i18n, rendimiento, accesibilidad, ops local)

Las recomendaciones son propuestas en el informe; **no implementar** hasta que Daniel apruebe.

## Entregable al ejecutar

Informe único: fallos, resultados tests, salas por N, docs, UI, portraits, blank screens, extras, hallazgos del navegador propio, cobertura exhaustiva funcionalidad/estética, y **recomendaciones priorizadas**. Sin diffs en la pasada de informe.
