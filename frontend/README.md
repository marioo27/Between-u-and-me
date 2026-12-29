# Between U & Me — frontend

Angular 22 app for [Between U & Me](../README.md).

## Run

```bash
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200).

## Scripts

```bash
npm start      # ng serve
npm run build  # production build → dist/between-u-and-me/browser
npm test       # Vitest unit tests
```

## Notes

- Games: `/` home catalog, `/nhie` Never Have I Ever, `/impostor` Impostor, `/whoami` Who Am I, `/cantante` Guess the artist, `/draft` Draft.
- Other: `/aleatorio` random numbers, `/nombres` names and groups.
- Settings: `/personalizacion` (theme, type, shadow, motion) · `/creditos` (author + portrait sources). Saved theme is applied in `index.html` before first paint.
- Language + navigation live in the header **settings menu** (`shared/site-menu`). Title-only pages use `shared/home-mark` to go home.
- Player lists (`shared/player-setup-list`): edit, drag-reorder, remove, undo. Room join trims spaces; the lobby shows a large copyable code.
- Content banks in `public/data/` (NHIE, Impostor, Who Am I ES/EN). Who Am I portraits in `public/portraits/<bucket>/`.
- SPA redirects for Netlify: `public/_redirects`.
- Full project docs (EN + ES): [root README](../README.md).
