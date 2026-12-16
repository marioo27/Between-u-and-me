# Who Am I — portrait rules

Source of truth for selecting photos (batches of 40 and any future expansion).
**Never use Wikimedia Commons** (`commons.wikimedia.org`, `upload.wikimedia.org`).
Prefer official / press / manually curated sources. Manual bake only.

## Real-person photos — mandatory before accept

1. **Authentic real photograph** — not AI-generated, not fan art, not a drawing/illustration; not a logo, album cover, scoreboard, or graphic.
2. **No superimposed text / letters / watermarks / logos** that compete with the face (event backdrop branding OK only if the face stays clear and dominant).
3. **No artificial white pad** from our bake — never letterbox with white (or any empty color).
4. **No letterbox / pillarbox bars** — no white/black/empty bands; the frame must be filled with picture content edge-to-edge.
5. **Full face** — forehead and hair visible; no cutting forehead, hair, or chin. Face dominant (shoulders-up).
6. **Sharp** — no blur that hides identity.
7. **Well lit** — face readable; no heavy shadows that hide features.
8. **Low noise** — no heavy grain/compression that ruins the face.
9. **Face recognizable and centered**.
10. **Immediate trust / identity** — instantly recognizable as that person; no ambiguity.
11. **Background that does not distract** — “clean” means non-distracting (gala / event fabric backdrop is OK). It does **not** mean a white void.
12. **No filters applied** — keep the original photographic look; no Instagram-style or beauty filters in bake.
13. **Up-to-date and coherent** — recent look (≥ NOW−2 for living/active); matches who they are now.
14. **Verified real-person identity** — never confuse with song/album titles, bridges, colleges, or namesakes.
15. **Visual QA of downloaded pixels** — inspect the image; do not trust filenames alone.

## Fiction / cartoon characters

**General principle — no invented images:** for **any** fictional character (live-action, cartoon series such as Billy & Mandy, anime, comic, games, etc.): **do not generate, draw, render, or create the image with AI** (or by hand for this pipeline). **Zero** own generation, **zero** fan art, **zero** invented likenesses.

- **Valid only:** a **real image that already exists** — published, archival, or from the original production (official still, promo, frame/screenshot from the show/film, or a real photograph of the actress/actor who plays the role, e.g. Scarlett Johansson as Black Widow). Prefer the most recognizable existing likeness.
- **Invalid:** AI generations, DIY drawings/renders, fan art, cosplay substitutes when a production image is required, or any newly invented picture of the character. Also invalid: AI/drawn stand-ins of **real people** whose names collide with a character (e.g. Billie Eilish / Mandy Moore for Billy & Mandy).
- **Never invent a fill.** If existing images keep failing the rules, keep searching (see end-to-end flow). After enough failed candidates, **report to the user** and wait for a hand-picked photo — do not ship a weak likeness.
- Quality / framing (unchanged): sharp, low noise, instantly recognizable, centered, non-distracting background, no filters, no letterbox/pillarbox bars, frame filled.

## Folder layout (by image type)

Portraits live under `frontend/public/portraits/<bucket>/`. Bank `image` paths must match. **Rebuilds: do not reuse/recover old bank photos** — fresh sources only.

| Path | Bucket |
|------|--------|
| `portraits/music/` | Music |
| `portraits/streamers/` | Streamers / creadores ES |
| `portraits/tiktokers/` | TikTokers |
| `portraits/sports/` | Sports |
| `portraits/actors/` | Actors / series-cine |
| `portraits/social/` | Instagram / YouTube / humor redes |
| `portraits/other/` | Politics / history / royalty (tiny %) |
| `portraits/fiction/` | Fiction (`role` = franchise) |
| `portraits/animals/` | Famous real animals (`tags`: `animals`, `famous`; `role` = species / short label) |
| `portraits/rejects/` | **Temporary only** — rejects while replacing; then delete |
| `portraits/_raw/` | Scratch before bake; wipe when batch done |

### Famous real animals

Authentic press/archival photos only (no AI, no Commons). Center the **animal** (not a human companion). Subject must be instantly recognizable as that individual when famous for a specific look (e.g. Paul with flag boxes, Punch with plush).

`_audit_rescue/` is archival only — do not pull into a rebuild unless the user explicitly says so.

## Temporary bad files and crops (cleanup policy)

1. **Temporary only** — bad photos live briefly in `rejects/` while hunting a replacement.
2. **Delete after the good one is confirmed** — good file stays in its bucket; delete from `rejects/`.
3. **Crop on the candidate** — crop in the bucket folder; keep only the clean square.
4. Bank paths: `/portraits/<bucket>/<slug>.jpg` + ES/EN `role`.

## Dates (living / active)

- Prefer current year; accept **≥ NOW−2** (e.g. 2024+ in 2026).
- Deceased / inactive: best recognizable authentic photo available.
- Never fill with a mediocre or rule-breaking image.

## Pipeline expectations

- Agent searches exhaustively first (manual; no Commons).
- Selection is **extremely strict**: prefer telling the user “I need a hand photo” over shipping anything bad, invented, fake, unrecognizable, low-quality, or rule-breaking.
- Deliveries must be **100% rule-compliant**; user may spot-check a couple.
- A failed photo ≠ failed character: keep looking for another source.
- **Target bank size:** **400** portraits (45% real / 55% fiction per mix table). Grow in **QA’d batches** (e.g. 20–40); never dump unverified mass fills.

## Periodic exclusion filter (mandatory)

Re-run this filter **periodically** on the whole bank (and on every new batch before it ships):

1. Open each portrait and judge pixels against the real/fiction rules (logo/text on face, unrecognizable, bad quality, letterbox, AI/fan art, wrong identity, weak for ~20–30 ES audience → **out**).
2. **If there is any doubt → out.** Replace via the end-to-end flow; do not leave a “maybe.”
3. Remove bank entry + move/delete the bad file (`rejects/` only while hunting a replacement, then delete).
4. **If too many would change at once** (large wipe, dozens failing, or a full rebuild like “replace everything with 400”): **stop and tell the user** before mass-deleting good photos. Do not silently empty the bank or flood it with unchecked images.

## Audience (who we pick for)

Primary players: **young adults in Spain (~early 20s to ~30 max)**. Prefer faces they recognize from TikTok/Instagram, Spotify, Twitch, fútbol, series, y memes — not obscure niche politics. Classic icons (e.g. Audrey Hepburn) OK sparingly if instantly recognizable to that age band.

### Categories to draw from (mix reals + fiction)

Use these when **deciding** who enters the bank. Still apply all photo rules when sourcing the image.

| Priority | Category | Examples of the kind of name (not a must-include list) |
|----------|----------|--------------------------------------------------------|
| High | **Música (España / Latam / global pop)** | Rosalía, Bad Bunny, Quevedo, Shakira, Billie, Taylor, Aitana |
| High | **Streamers / creadores ES** | Ibai, Auron, TheGrefg, Illojuan, Rubius (cara actual reconocible) |
| High | **TikTokers (ES + muy conocidos)** | Lola Lolita, Rivero, Nissaxy, Miare, Kidi, Germán Garmendia/Luisito si pegan Latam; globales solo si la cara es obvia (p. ej. Khaby Lame) |
| High | **Fútbol / deporte que se ve en España** | jugadores LaLiga/Champions, selección, Nadal/Alcaraz, F1 si es muy mediático |
| High | **Actores / actrices de series y cine que pegan ahora** | Zendaya, Pedro Pascal, Timothée, península + Hollywood joven |
| High | **Ficción mainstream** | Marvel/DC vivos en pantalla, Star Wars icónicos, Pixar/DreamWorks, Simpsons/R&M si la cara es inequívoca |
| Medium | **Instagram / YouTube / humor redes** | Dulceida, Laura Escanes, Jordi Wild, Wismichu, DjMaRiiO — cara estable, no meme suelto |
| Medium | **Realeza / figuras ES muy conocidas** | solo caras que un joven identificaría al instante |
| Low | **Política / empresarios / historia** | pocos; solo ultrapopulares (evitar relleno político o clásicos en B/N salvo iconos totales) |
| Avoid as filler | Nombres que solo conoce un friki, cameos, o caras “de Wikipedia” sin eco cultural actual |

### Target mix (% of the whole bank / batch)

Macro: **45% reales** · **55% ficción**. Prefer Spanish-speaking fame when two options are equal. Soft targets (± a few points OK); never fill a % with a weak face.

| % | Type | Notes |
|---|------|--------|
| **12%** | Música | ES / Latam / pop global |
| **8%** | Streamers / creadores ES | Twitch/YouTube grandes |
| **7%** | TikTokers | cara estable (ver reglas abajo) |
| **8%** | Deporte | fútbol + tenis/F1 muy mediáticos |
| **7%** | Actores / series-cine | caras “de ahora” |
| **2%** | Instagram / YouTube / humor redes | Dulceida, Jordi Wild… |
| **1%** | Política / empresarios / historia / realeza | solo ultrapopulares |
| **55%** | Ficción mainstream | Marvel/DC, Star Wars, Pixar/DreamWorks, series animadas icónicas, etc. |

*(Reales suman 45%: 12+8+7+8+7+2+1.)*

**Example on 40 portraits:** ~5 música, ~3 streamers, ~3 tiktokers, ~3 deporte, ~3 actores, ~1 redes/humor, ~0–1 “otros reales”, **~22 ficción**.

When expanding toward **400**, compare the current bank to this table and **fill the thinnest buckets first**. On ~400: ~180 reales / ~220 ficción (e.g. ~48 música, ~32 streamers, ~28 tiktokers, ~32 deporte, ~28 actores, ~8 redes, ~4 otros, ~220 ficción).

### TikTokers — how to pick

**Yes:** named TikTokers with a recognizable **face** and lasting presence among young people in Spain (own brand, collabs, TV/Twitch crossover OK).

**No:** anonymous “audio of the week,” POV accounts, one-hit dances, AI faces, or anyone you’d only know with text on screen.

**Checks before adding:** (1) public name, (2) guessable from face alone, (3) months/years of presence not one clip, (4) still current, (5) real photo that passes portrait rules. If unsure → skip and pick music/fútbol/series instead.

## End-to-end flow — from “decide character” to one kept photo

Do this **per character**. Be **extremely strict**. Never accept a photo that is “almost” good.

### 1. Decide

1. Pick the character from the **Audience categories** above (young Spain recognizability first).
2. Confirm slug/filename: lowercase ASCII, e.g. `zendaya.jpg`, `homer_simpson.jpg`.
3. Confirm type:
   - **Real** → must be an authentic recent photo of that person.
   - **Fiction** → must be an existing production/promo/still (or actor-in-role photo). No AI, no fan art.
4. Check we do not already have a good portrait in `portraits/`, `portraits/test/`, or `_audit_rescue/`.

### 2. Search (repos first, then web) — keep trying

1. Open the matching list in **Preferred image repos** below.
2. Search **only** for this character — pull a few candidates at a time, never the whole dataset.
3. If a candidate fails the rules → **discard that photo only** and search for another. Do **not** drop the character on the first fails.
4. If the repos miss or candidates keep failing → continue on official / press / production sources on the open web.
5. **Never** use Wikimedia Commons.
6. Reject immediately (before bake): wrong identity, namesakes, logos, graphics, AI, fan art, heavy text on face, tiny/blurry crops, unrecognizable likeness, bad quality.

### 3. Stage raw candidates

1. Save raw downloads to a temp spot (e.g. `portraits/rejects/` or a local `_raw/` scratch).
2. Name them clearly (`zendaya_c1.jpg`, …) so rejects are easy to delete.
3. **Open each file and look at the pixels** (rule 15). Do not trust the filename or dataset label alone.

### 4. Strict pre-bake QA (one candidate at a time)

A candidate is accepted for bake **only if it passes 100%** of the real or fiction checklist:

- Identity correct and **instantly** recognizable (no doubt).
- Full face (forehead/hair/chin not cut off).
- Sharp, lit, low noise; no competing text/watermark.
- No letterbox/pillarbox; content fills the frame (or bars will be croppable without cutting the face).
- Real: authentic photo, look ≥ NOW−2 if living/active.
- Fiction: existing production image only — never invented/AI/fan art.

If it fails **any** rule → reject that photo, go back to step 2 for another source.

**After ~10 distinct candidate photos** that still do not pass 100%:

1. Stop shipping for this character.
2. Note the character + short reasons the candidates failed.
3. **Tell the user** and ask for a hand-picked photo (or approval to skip).
4. **Do not** invent, generate, or “make do” with a bad/false/unrecognizable/low-quality image. Prefer empty slot + user photo over a bad entry.

### 5. Bake to square WIP

1. Bake only a 100%-passing winner (no white pad; cover crop to 640×640):

```bash
node scripts/bake-portraits-to-test.mjs --from=<raw_dir> --out=frontend/public/portraits/test/nuevas --files=<slug>.jpg
```

Use `test/rescatadas/` instead of `nuevas/` when the source is a rescued audit file.

2. If edges still show bars after bake, crop the **candidate in `test/`** (or re-run bake / `crop-letterbox-portraits.mjs` on that file). Keep only the clean square.
3. Bad bake → treat as another failed candidate: aside to `rejects/`, try the next source. Delete from `rejects/` once a good one is confirmed.

### 6. Final visual QA (mandatory — still 100%)

Open the baked JPG in `test/` and check again:

- No white/black bars or fringe at any edge.
- Forehead and hair still visible after the square crop.
- Face centered and dominant; background non-distracting (not a white void).
- Still looks like the same person/character; no bake artifacts or filters.
- Still **instantly** recognizable.

Fail → discard that bake (counts toward the ~10), try another candidate from step 2. Pass → this is the kept photo.

### 7. Wire into the bank (only after the photo passes 100%)

1. Point the Who Am I entry at `/portraits/test/nuevas/<slug>.jpg` (or `rescatadas/`) while WIP.
2. Set **`role`** (shown under the portrait in-game) — update **ES and EN** together:
   - **Real person:** occupation label (`cantante` / `singer`, `actor` / `actor`, `streamer`, …).
   - **Fiction:** franchise / show / game the character comes from — short and recognizable (e.g. `Pokémon`, `Phineas y Ferb` / `Phineas and Ferb`, `Toy Story`, `Star Wars`, `Marvel`). Not “personaje” / “character”.
3. After user validates the batch: promote JPGs to `frontend/public/portraits/<slug>.jpg`, update paths, clear WIP from `test/`, empty `rejects/`. **Never delete `_audit_rescue/`.**

### Done when

One square JPG passes **100%** of the rules under `test/` (or root after promote), banks point to it, and leftover rejects are deleted from `rejects/`.  
**Or** after ~10 failed candidates: character noted, user told, waiting for a hand photo — **no bad portrait in the bank**.

## Preferred image repos (look here first)

**Priority #1: the photo must pass the rules 100%.** Source is secondary (repos, press, production stills, open web — still **no Commons**, no AI/fan art / invented images). If a dataset often fails QA, **ignore it** and look elsewhere.

When you **decide a character**, try useful repos first when they help, then the open web. Pull **only** the few candidates you need — never bulk-download a whole set. A hit in a repo that fails the rules is a reject; keep searching.

### Real people

| Repo | Notes |
|------|--------|
| HF [`tonyassi/celebrity-1000`](https://huggingface.co/datasets/tonyassi/celebrity-1000) | **First stop.** ~18k face crops, ~1000 named celebs, multiple shots per person. |
| HF [`dimzhead/imdb_faces_age_gender_name_256`](https://huggingface.co/datasets/dimzhead/imdb_faces_age_gender_name_256) | ~512k faces with `name`; good fallback when celebrity-1000 lacks someone. Crops are 256×256 — check sharpness/framing. |
| Kaggle [`farzadnekouei/50k-celebrity-faces-image-dataset`](https://www.kaggle.com/datasets/farzadnekouei/50k-celebrity-faces-image-dataset) | ~50k celeb faces (~333 MB). Use if HF misses the person. |

### Fiction / cartoon (existing production images only)

| Repo | Notes |
|------|--------|
| ~~Kaggle Simpsons dumps~~ (`alexattia`, `kostastokis`, `diegopyll`, …) | **Ignore.** Episode-frame dumps fail quality almost always — not worth searching. |
| Kaggle [`yoongtran/rick-and-morty-characters`](https://www.kaggle.com/datasets/yoongtran/rick-and-morty-characters) or [`parvav/rick-and-morty-images-dataset`](https://www.kaggle.com/datasets/parvav/rick-and-morty-images-dataset) | R&M images (~100 MB). Prefer these over the huge dump. |
| Kaggle [`mriffaud/rick-and-morty`](https://www.kaggle.com/datasets/mriffaud/rick-and-morty) | Large R&M character image set (~1.7 GB). Fallback only. |
| Kaggle [`sayehkargari/disney-characters-dataset`](https://www.kaggle.com/datasets/sayehkargari/disney-characters-dataset) | Disney characters (~609 MB). |
| Kaggle [`ayaanmustafa/marvel-characters-classification`](https://www.kaggle.com/datasets/ayaanmustafa/marvel-characters-classification) | Marvel (~39 MB). Prefer before larger Marvel dumps. |
| Kaggle [`hchen13/marvel-heroes`](https://www.kaggle.com/datasets/hchen13/marvel-heroes) | Marvel heroes (~1.1 GB). Fallback. |

**Not listed on purpose:** anime series-only label sets (e.g. HF `adi2606/Anime_Characters` — images exist but labels are show names, not characters), unlabeled cartoon-face dumps, caption/URL-only anime banks, and metadata-only character CSVs. Do not treat those as portrait sources.
