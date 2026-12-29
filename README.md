# Between U & Me

<p align="left">
  <img src="https://img.shields.io/badge/Angular-22-DD0031?style=for-the-badge&logo=angular&logoColor=white"/>
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Vitest-Tests-6E9F18?style=for-the-badge&logo=vitest&logoColor=white"/>
  <img src="https://img.shields.io/badge/Deploy-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white"/>
  <img src="https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-MIT-2ea44f?style=for-the-badge"/>
</p>

**Live app:** [https://between-u-and-me.netlify.app](https://between-u-and-me.netlify.app)  
**API (rooms):** [https://between-u-and-me.onrender.com](https://between-u-and-me.onrender.com) · health: [`/api/health`](https://between-u-and-me.onrender.com/api/health)

[English](#english) · [Español](#espanol)

---

<a id="english"></a>

## English

**Public web app** | **Party games for friends** | **No login · Rooms via Render**

Between U & Me is a small game stash for your friend group. Games today:

- **Never Have I Ever** — random prompts; local or multi-device room (same phrase synced).
- **Impostor** — pass-the-phone or room mode with seat claims per device.
- **Who Am I** — characters to guess with yes/no questions; portraits when available; local or room. Host can **reroll** an impossible character once per seat during play.
- **Real name** (`/cantante`) — local only: see the civil name, type the stage name; optional hard hints (text → crop → silhouette); full photo only on reveal.
- **Draft** (`/draft`) — local only: 2–6 players, editable starting budget (default €20) and slots; table bids out loud, phone logs who bought what (min €1); side-by-side rosters at the end.

**Other** tools, separate from the games:

- **Random numbers** (`/aleatorio`) — draw one or more numbers from a range split into bands, with one or more steps in each band. More than one number uses hold-to-reveal cards.
- **Names and groups** (`/nombres`) — add names, draw one at random, or split them into groups. The app suggests roughly equal groups (12 names → 3 groups of 4) and you can change the group count or the people per group. If the names do not divide evenly, some groups get one more person.

Language (ES ↔ EN) lives in the **settings menu (☰)** in the header, plus a **Personalization** page (`/personalizacion`: theme, font size, button shadow, reduce motion). The saved theme is applied before the first paint, so a reload in dark mode does not flash cream. **Credits** (`/creditos`) list the author and Who Am I image sources. Each game has **Room · multi-device** (create / join). Join strips spaces and uppercases the 6-character code. In the lobby the code is shown large with **Copy code**. Leaving a room asks for double confirmation.

**Player setup list** (Impostor, Who Am I, Draft, names, room lobbies): edit names inline, **drag handle on the left** to reorder, **× on the right** to remove. After a remove, **Undo** restores that name in the same place for a few seconds. In rooms, only the host can edit; changes sync to every device.

On game setup, **How to play** and **Room** are secondary links; **Start** / **Next** stay the main action. Impostor keeps players and categories visible; chaos, what the impostor sees, reveal order, and discreet mode sit under **More options** (closed by default). Random-number bands start collapsed (**Tap to edit**).

**i18n for contributors:** product source language is Spanish (`es`). Any new/changed/removed UI string in `frontend/src/app/core/i18n/i18n.ts` (and paired content banks `*-es.json` / `*-en.json`) must update **`es` and `en` in the same change**.

### Screenshots (examples)

Settings menu (☰) is shown once in the [Español](#capturas-ejemplos) screenshots — same panel for both languages.

#### Home

![Home](docs/screenshots/home-en.png)

#### Personalization

![Personalization](docs/screenshots/personalization-en.png)

#### Credits (author + Who Am I image sources)

![Credits](docs/screenshots/credits-en.png)

#### Never Have I Ever

![Never Have I Ever](docs/screenshots/nhie-en.png)

#### Impostor — setup (players, categories, more options folded)

![Impostor — setup](docs/screenshots/impostor-setup-en.png)

#### Impostor — civilian (secret word)

![Impostor — civilian](docs/screenshots/impostor-civilian-en.png)

#### Impostor — impostor (role + hint)

![Impostor — impostor](docs/screenshots/impostor-impostor-en.png)

#### Who Am I — setup

![Who Am I — setup](docs/screenshots/whoami-setup-en.png)

#### Who Am I — memorize / play (hold to reveal)   

![Who Am I — play](docs/screenshots/whoami-play-en.png)

#### Who Am I — players with character portraits

![Who Am I — portraits](docs/screenshots/whoami-portraits-en.png)

#### Room — create or join

![Room hub](docs/screenshots/room-hub-en.png)

#### Room — lobby (large code + copy, host adds seats, then starts)

![Room lobby](docs/screenshots/room-lobby-en.png)

### What you get

- Home: brand toast, three color cards, then pick a game
- Floating print-style atmospheres (per game / NHIE by category)
- Per-game multi-device rooms (create or join with a code; lobby shows the code large with copy)
- Header settings menu: language, Personalization, Credits, game shortcuts, and Other tools
- Personalization page: theme, type scale, button shadow, reduce motion
- Credits page: app author + portrait attribution (TVmaze / press & promo stills)
- Shared player setup list (edit / drag-reorder / remove / undo) for Impostor, Who Am I, Draft, names, and room lobbies
- NHIE: JSON prompt banks; room syncs the same phrase
- Impostor: players, categories, extra options folded, discreet cards, hold-to-flip reveal (local + room setup)
- Who Am I: 441 characters with local portraits; in rooms the **host** can change a character (**1 reroll per seat** in play)
- Real name (`/cantante`): local quiz — civil name → stage name; optional hints; portraits reused from Who Am I
- Draft (`/draft`): local, 2–6 players — editable budget/slots, theme packs + custom, phone as scoreboard (who/price, min €1)
- Other: random numbers (`/aleatorio`, bands collapsed until you edit) and names/groups (`/nombres`)
- Static UI on Netlify + rooms API on Render (Docker)

### Content banks (counts)

Mirrored under `frontend/public/data/` and `backend/data/` (ES + EN where the game needs both).

| Game | Size | Example |
|------|------|---------|
| **Never Have I Ever** | **630** prompts · **10** categories | *Never have I ever done it without really wanting to.* |
| **Impostor** | **16** categories · **320** words (20 each) | Category *animales* → word **Cat** (hint: couch) |
| **Who Am I** | **441** characters | **Iron Man** |
| **Real name** | **37** playable · **1364** autocomplete names (front only) | **Mauro Ezequiel Lombardo** → **Duki** |
| **Draft** | **8** theme packs · **50** items each (front only) + custom | Patio: pool, hot tub, empty greenhouse… |

Who Am I entries are real characters only (fiction or public figures / ad mascots treated as characters). Animals or objects only when they are named characters (e.g. Toothless, BMO). Portraits live under `frontend/public/portraits/<bucket>/`. Helper scripts under `scripts/`.

### Tech stack

- **Angular 22** — standalone components
- **TypeScript 6** — frontend (`~6.0.2`); backend TypeScript 5.x
- **Node.js 22+** (Angular 22 needs ^22.22.3 / ^24.15+) — CI and API Docker use Node 22
- **Express + Socket.IO** — in-memory rooms (per-tab `deviceId` via `sessionStorage`)
- **CSS tokens** — Overprint + Sticker (+ personalization theme / type scale)
- **Vitest** — unit tests (deck / deal logic)
- **Static JSON** — `frontend/public/data/` (+ mirrored banks under `backend/data/`)
- **Netlify** — UI · **Render** — API
- **CI** — GitHub Actions: frontend tests, backend `npm test` (typecheck), room smokes against a local API

### Run locally

```bash
# API (rooms) — terminal 1
cd backend
npm install
npm run dev
# → http://localhost:3000  health: /api/health

# UI — terminal 2
cd frontend
npm install
npm start
# → http://localhost:4200
```

Dev `apiUrl` defaults to `http://localhost:3000` in `frontend/src/environments/environment.ts`.

### Scripts

**Frontend** (`frontend/`):

```bash
npm start      # Dev server → http://localhost:4200
npm run build  # Production build
npm test       # Unit tests
```

**Backend** (`backend/`):

```bash
npm run dev    # tsx watch
npm run build  # tsc + copy data
npm start      # node dist/index.js
npm test       # typecheck (tsc --noEmit)
```

**Who Am I portraits / room smokes** (repo root; API on `:3000` for room smokes):

```bash
node scripts/bake-missing-whoami-portraits.mjs --limit=80
node scripts/smoke-rooms-multi.mjs
node scripts/smoke-whoami-rooms.mjs
node scripts/rng-bands-qa.mjs
```

`rng-bands-qa.mjs` needs the UI on `:4200`. It runs the frontend unit tests and a local browser check of the random-number bands.

More detail: [frontend/README.md](frontend/README.md)

### Project structure

```text
Between-u-and-me/
├── AGENTS.md                # short map for AI agents
├── .cursor/rules/           # Cursor project rules
├── backend/                 # Express + Socket.IO (rooms)
│   ├── Dockerfile
│   ├── data/                # word / character banks for the API
│   └── src/
├── docs/screenshots/        # README captures (EN + ES)
├── frontend/
│   ├── public/brand/        # logo + toast video
│   ├── public/data/         # client JSON banks
│   ├── public/portraits/    # Who Am I face crops
│   └── src/app/
│         ├── core/i18n/ room/ whoami/
│         ├── pages/ home/ neverHaveIEver/ impostor/ whoAmI/ singer-realname/ draft/ random-number/ name-draw/ room/ personalization/ credits/
│         └── shared/ site-menu/ home-mark/ game-atmosphere/ whoami-portrait/ player-setup-list/
├── scripts/                 # bank expand / portrait bake helpers
├── LICENSE
└── README.md
```

### Deploy on Netlify (UI)

| Setting | Value |
|---------|--------|
| Base directory | `frontend` |
| Build command | `npm run build` |
| Publish directory | `dist/between-u-and-me/browser` |

SPA fallback: `/*` → `/index.html` (`200`). Ships `frontend/public/_redirects`.

Production `apiUrl` is set in `frontend/src/environments/environment.prod.ts` to  
`https://between-u-and-me.onrender.com`.

### Deploy on Render (API / rooms)

| Setting | Value |
|---------|--------|
| Language | Docker |
| Root Directory | `backend` |
| Dockerfile Path | `Dockerfile` (or `backend/Dockerfile` if Root is empty) |
| Docker Build Context | `backend` (if Root is empty) |
| Branch | `main` |
| Health check | `/api/health` |

Environment variables:

- `CORS_ORIGIN` = `https://between-u-and-me.netlify.app` (add `http://localhost:4200` if you test prod API from local UI)
- `PORT` — set by Render

Free instances sleep when idle; the room lobby shows a connecting / waking hint. First request after sleep can take a few seconds.

### License

MIT License. See [LICENSE](LICENSE).

---

<a id="espanol"></a>

## Español

**Aplicación web pública** | **Juegos para tu grupo de amigos** | **Sin login · Salas en Render**

Between U & Me es un almacén pequeño de juegos. Ahora mismo:

- **Yo Nunca** — frases al azar; local o sala multi-dispositivo (misma frase).
- **Impostor** — pasar el móvil o sala con claim de asientos por dispositivo.
- **Quién soy** — personajes; ves ajenos y adivinas el tuyo; fotos cuando hay; local o sala. El **anfitrión** puede **cambiar** un personaje imposible (**1 vez por asiento** en partida).
- **Nombre real** (`/cantante`) — solo local: ves el nombre civil, escribes el artístico; pistas opcionales (texto → recorte → silueta); foto completa solo al revelar.
- **Draft** (`/draft`) — solo local: de 2 a 6 jugadores, presupuesto editable (default 20 €) y huecos; pujáis en alto, el móvil apunta quién compra (mín. 1 €); plantillas lado a lado al final.

Herramientas de **Otros**, aparte de los juegos:

- **Números aleatorios** (`/aleatorio`) — saca uno o varios números de un rango partido en franjas, con uno o varios pasos en cada franja. Si salen varios, se ven en cartas que hay que mantener pulsadas.
- **Nombres y grupos** (`/nombres`) — metes nombres, sacas uno al azar o los repartes en grupos. La app propone grupos más o menos iguales (12 nombres → 3 grupos de 4) y puedes cambiar cuántos grupos o cuántas personas por grupo. Si no salen justos, algún grupo tiene uno más.

El idioma (ES ↔ EN) se cambia en el **menú de ajustes (☰)**, y hay una página de **Personalización** (`/personalizacion`: tema, tamaño de letra, sombra de botones, reducir movimiento). El tema guardado se aplica antes del primer pintado, así que recargar en oscuro no enseña un flash crema. **Créditos** (`/creditos`) indican el autor y de dónde salen las fotos de Quién soy. En cada juego hay **Sala · varios dispositivos** (crear o unirse). Al unirte se quitan espacios y el código de 6 caracteres pasa a mayúsculas. En el lobby el código se ve grande, con **Copiar código**. Salir de una sala pide doble confirmación.

**Lista de jugadores** (Impostor, Quién soy, Draft, nombres, lobbies de sala): editar nombres, **arrastrar a la izquierda** para reordenar, **× a la derecha** para quitar. Tras quitar, **Deshacer** devuelve ese nombre al mismo sitio unos segundos. En salas solo el host edita; se sincroniza en todos los dispositivos.

En el setup de los juegos, **Cómo jugar** y **Sala** son enlaces secundarios; **Empezar** / **Siguiente** se quedan como acción principal. En Impostor siguen a la vista jugadores y categorías; caos, qué ve el impostor, orden al revelar y modo discreto van en **Más opciones** (cerrado por defecto). En números aleatorios las franjas empiezan plegadas (**Pulsa para editar**).

**i18n para contribuidores:** el idioma fuente del producto es español (`es`). Cualquier string nueva/cambiada/eliminada en `frontend/src/app/core/i18n/i18n.ts` (y bancos `*-es.json` / `*-en.json`) debe actualizar **`es` y `en` en el mismo cambio**.

### Capturas (ejemplos)

#### Portada

![Portada](docs/screenshots/home-es.png)

#### Menú ☰ (idioma + atajos; una sola captura para ES/EN)

![Menú](docs/screenshots/menu-es.png)

#### Personalización

![Personalización](docs/screenshots/personalization-es.png)

#### Créditos (autor + fuentes de imágenes de Quién soy)

![Créditos](docs/screenshots/credits-es.png)

#### Yo Nunca

![Yo Nunca](docs/screenshots/nhie-es.png)

#### Impostor — setup (jugadores, categorías, más opciones plegadas)

![Impostor — setup](docs/screenshots/impostor-setup-es.png)

#### Impostor — civil (palabra secreta)

![Impostor — civil](docs/screenshots/impostor-civilian-es.png)

#### Impostor — impostor (rol + pista)

![Impostor — impostor](docs/screenshots/impostor-impostor-es.png)

#### Quién soy — setup

![Quién soy — setup](docs/screenshots/whoami-setup-es.png)

#### Quién soy — memorizar / jugar (mantener pulsado)

![Quién soy — partida](docs/screenshots/whoami-play-es.png)

#### Quién soy — jugadores con fotos de personaje

![Quién soy — retratos](docs/screenshots/whoami-portraits-es.png)

#### Sala — crear o unirse

![Hub de sala](docs/screenshots/room-hub-es.png)

#### Sala — lobby (código grande + copiar, el host añade asientos y empieza)

![Lobby de sala](docs/screenshots/room-lobby-es.png)

### Qué incluye

- Portada con brindis, cajitas de color y catálogo de juegos
- Atmósferas con iconos flotantes (por juego / por categoría en Yo Nunca)
- Salas por juego (crear / unirse con código; el lobby muestra el código grande y copiar) vía Socket.IO
- Menú ☰: idioma, Personalización, Créditos, juegos y Otros
- Página de personalización: tema, tipografía, sombra, reducir movimiento
- Página de créditos: autor + atribución de retratos (TVmaze / stills y prensa)
- Lista compartida de jugadores (editar / reordenar / quitar / deshacer) en Impostor, Quién soy, Draft, nombres y salas
- Impostor en sala con el mismo tipo de ajustes que en local; las opciones extra van plegadas
- Quién soy: 441 personajes con retratos locales; en sala el host puede **Cambiar** / **Cambiar el mío**
- Nombre real (`/cantante`): quiz local — nombre civil → artístico; pistas opcionales; fotos de Quién soy
- Draft (`/draft`): local, de 2 a 6 jugadores — presupuesto/huecos editables, packs + custom, móvil como marcador (quién/precio, mín. 1 €)
- Otros: números aleatorios (`/aleatorio`, franjas plegadas hasta que las editas) y nombres/grupos (`/nombres`)
- Modo local pass-the-phone sigue disponible

### Bancos de contenido (números)

Misma data en `frontend/public/data/` y `backend/data/` (ES + EN cuando el juego lo necesita).

| Juego | Cantidad | Ejemplo |
|-------|----------|---------|
| **Yo Nunca** | **630** frases · **10** categorías | *Yo nunca lo he hecho sin haber querido.* |
| **Impostor** | **16** categorías · **320** palabras (20 por categoría) | Categoría *animales* → palabra **Gato** (pista: sofá) |
| **Quién soy** | **441** personajes | **Iron Man** |
| **Nombre real** | **37** jugables · **1364** nombres en autocompletado (solo front) | **Mauro Ezequiel Lombardo** → **Duki** |
| **Draft** | **8** packs · **50** ítems cada uno (solo front) + custom | Patio: piscina, jacuzzi, invernadero vacío… |

Quién soy: solo personajes de verdad (ficción o famosos / mascotas de anuncio que cuenten como personaje). Animales/objetos solo si tienen nombre propio (p. ej. Desdentado, BMO). Fotos en `frontend/public/portraits/<bucket>/`. Scripts en `scripts/`.

### Tecnologías

- **Angular 22** + **TypeScript 6** (front) · **Express / Socket.IO** (API)
- **JSON** de contenido + salas en memoria; `deviceId` por pestaña (`sessionStorage`)
- **Netlify** (UI) + **Render** (API Docker) · CI con tests y smokes de salas

### Ejecutar en local

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm start
```

UI: [http://localhost:4200](http://localhost:4200) · API: [http://localhost:3000/api/health](http://localhost:3000/api/health)

### Desplegar

- **Netlify:** base `frontend`, build `npm run build`, publish `dist/between-u-and-me/browser`; `apiUrl` de producción → `https://between-u-and-me.onrender.com`.
- **Render:** Docker, Root `backend`, Dockerfile `Dockerfile`, health `/api/health`, env `CORS_ORIGIN=https://between-u-and-me.netlify.app`.

### Licencia

Licencia MIT. Consulta [LICENSE](LICENSE).
