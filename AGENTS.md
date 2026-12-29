# AGENTS — Between U & Me

Short map for AI agents. Project rules live in [`.cursor/rules/`](.cursor/rules/) (`project.mdc` always on; `i18n.mdc` when editing i18n).

## Layout

| Path | Role |
|------|------|
| `frontend/` | Angular 22 app (games UI, i18n, room client) |
| `backend/` | Express + Socket.IO rooms API + Dockerfile |
| `README.md` | Human docs (EN + ES); **ask before changing** if code diverges |

## Key app paths

- Routes: `frontend/src/app/app.routes.ts`
- i18n: `frontend/src/app/core/i18n/i18n.ts` (update **es + en** together)
- Rooms client: `frontend/src/app/core/room/`
- Room UI: `frontend/src/app/pages/room/`
- Games: `frontend/src/app/pages/neverHaveIEver/`, `impostor/`, `whoAmI/`, `singer-realname/` (`/cantante`), `draft/` (`/draft`)
- In-app back (gesture / browser): `frontend/src/app/core/navigation/in-app-back.ts` — games push a layer on leave-setup so back returns to setup, not home
- Personalization: `frontend/src/app/pages/personalization/` → `/personalizacion`
- Credits: `frontend/src/app/pages/credits/` → `/creditos`
- Shared player setup list: `frontend/src/app/shared/player-setup-list/` (edit, left drag-reorder, right ×, undo)
- Home mark on title-only bars: `frontend/src/app/shared/home-mark/`
- Prod API URL: `frontend/src/environments/environment.prod.ts` → `https://between-u-and-me.onrender.com`

## Deploy

- **Netlify**: base `frontend`, publish `dist/between-u-and-me/browser`
- **Render**: live API `https://between-u-and-me.onrender.com` (`/api/health`). Docker root `backend`, Dockerfile `Dockerfile`, env `CORS_ORIGIN=https://between-u-and-me.netlify.app`
- Do **not** use the old `i-aint-ur-fan` or `between-u-and-me-api.onrender.com` hostnames

## Agent musts

1. **i18n**: ES and EN in the same change.
2. **Docs**: if code contradicts or outgrows README/docs, warn and get confirmation before editing docs.
3. Prefer small, reversible edits; no secrets; no push unless asked.
4. **Tone**: explain what you did at a high level (what/why). Not just “Hecho” + file bullets; more detail only if asked.
5. **Player games**: any new/changed game with named players uses the shared setup list — edit names, left drag-reorder, right × remove, undo after remove (`frontend/src/app/shared/player-setup-list/`). Same in room lobbies (host + sync).
6. **Shared fame bank**: any person/famous character added to another game must also land in Who Am I (4 banks + good portrait per `WHOAMI_PORTRAIT_RULES.md`) in the same change. Exception: Pokémon — only a few iconic ones in Who Am I; full Pokédex stays in the Pokémon game.

## Re-runnable QA plan

Exhaustive report-only QA (local `:4200` + `:3000` + browser): [`docs/qa/exhaustive-qa-suite.md`](docs/qa/exhaustive-qa-suite.md). 
When the user asks to run the exhaustive QA suite again, open that file and follow it end-to-end (sections a–k); default is **report only**, no code until they approve fixes.

## Security review (when expanding the app)

Checklist of vectors reviewed in the rooms audit + what to re-check when adding login, payments, admin, uploads, etc.: [`docs/security/security-review-checklist.md`](docs/security/security-review-checklist.md).
