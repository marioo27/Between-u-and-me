/**
 * Bake Who Am I portraits from Wikimedia Commons (no Google).
 *
 * Full rules: scripts/WHOAMI_PORTRAIT_RULES.md
 *
 * Real-person accept checklist (all must pass):
 * 1) Real photograph of the person (not logo/text/album/scoreboard/graphic).
 * 2) No superimposed text, letters, watermarks, or logos on the subject.
 * 3) No artificial white letterbox from bake — natural scene / clean crop only.
 * 4) Face recognizable and dominant (shoulders-up, full face).
 * 5) Visually verify downloaded pixels (never trust filename alone).
 * 6) Text or white-pad junk → discard and search again.
 * 7) Verified real-person identity (not song/album/place namesakes).
 * Plus: living/active photos preferably NOW, accept >= NOW-2 (2024+ in 2026);
 * never mediocre fill; ask user only as last resort after exhaustive search.
 *
 *   node scripts/rebuild-whoami-portraits-commons.mjs
 *   node scripts/rebuild-whoami-portraits-commons.mjs --pilot
 *   node scripts/rebuild-whoami-portraits-commons.mjs --from=scripts/whoami-20-reals.json --merge
 *   node scripts/rebuild-whoami-portraits-commons.mjs --only=Lionel_Messi
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);
const outDir = path.join(
  root,
  args.outdir ? String(args.outdir) : 'frontend/public/portraits',
);
const rescueDir = path.join(root, 'frontend/public/portraits/_audit_rescue');
/** When true, do not delete unrelated JPGs in outDir after bake. */
const NO_WIPE = !!args['no-wipe'] || !!args.outdir;
const UA =
  'BetweenUandMe/1.0 (https://between-u-and-me.netlify.app; whoami portraits rebuild; local-dev)';
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const NOW = new Date().getFullYear();
/** Living/active people: at most ~2 years back (2024+ when NOW=2026). */
const MIN_YEAR_ACTIVE = NOW - 2;
/** Absolute floor for living when nothing newer exists (last resort). */
const MIN_YEAR_FLOOR = 2023;

const JUNK =
  /\b(logo|wordmark|logotype|typography|balloon|figurine|statue|estatua|bust|sculpture|cosplay(?:er|ers)?|costume|bento|parade|float|cake|plush|lego|merchandise|fanart|fan\s*art|pixel|screenshot|box\s*art|cover\s*art|album\s*cover|album\s*art|saturaci[oó]n|poster\s*only|graffiti|mural|tattoo|wax|museum|stela|stele|hieroglyph|carretera|highway|road\s|intersection|folks|convention|pyrkon|otakuthon|comic[- ]?con|paparazzi|bloody|bloodied|gore|makeup\s*test|prosthetic|film\s*still|on[- ]?set|behind[- ]?the[- ]?scenes|bts)\b/i;

const PILOT = !!args.pilot;
const FROM = args.from ? String(args.from) : null;
const ONLY = args.only
  ? new Set(String(args.only).split(',').map((s) => s.trim()).filter(Boolean))
  : null;
/** When true with --from/--only, merge into banks instead of wiping. */
const MERGE = !!args.merge || !!ONLY;
/** Skip writing whoami JSON banks (portrait bake only). */
const NO_BANKS = !!args['no-banks'];
fs.mkdirSync(rescueDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 60);
}

function saveJson(rel, data) {
  const dest = path.join(root, rel);
  const tmp = `${dest}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, dest);
}

async function fetchJson(url, attempt = 0) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: ctrl.signal,
    });
    if ((res.status === 429 || res.status === 503) && attempt < 8) {
      clearTimeout(t);
      const wait = Math.min(120000, 8000 * 2 ** attempt);
      console.warn(`rate-limit ${res.status}; wait ${Math.round(wait / 1000)}s (try ${attempt + 1})`);
      await sleep(wait);
      return fetchJson(url, attempt + 1);
    }
    if (!res.ok) return null;
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function yearIn(text) {
  const ys = [...String(text || '').matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
  const ok = ys.filter((y) => y >= 2000 && y <= NOW + 1);
  return ok.length ? Math.max(...ok) : null;
}

async function wikiQid(title) {
  const key = title.replace(/_/g, ' ');
  for (const lang of ['en', 'es']) {
    const data = await fetchJson(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(key)}`,
    );
    const qid = Object.values(data?.query?.pages ?? {})[0]?.pageprops?.wikibase_item;
    if (qid) return qid;
    await sleep(600);
  }
  return null;
}

async function p18(qid) {
  const data = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&ids=${encodeURIComponent(qid)}`,
  );
  const val = data?.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (!val || typeof val !== 'string') return null;
  return val.startsWith('File:') ? val : `File:${val}`;
}

async function fileInfo(fileTitle) {
  const title = fileTitle.startsWith('File:') ? fileTitle : `File:${fileTitle}`;
  if (JUNK.test(title)) return null;
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000`,
  );
  const info = Object.values(data?.query?.pages ?? {})[0]?.imageinfo?.[0];
  if (!info) return null;
  const mime = String(info.mime || '');
  if (!mime.startsWith('image/') || mime.includes('svg')) return null;
  const url = info.thumburl || info.url;
  if (!url) return null;

  const meta = info.extmetadata || {};
  const metaYear =
    yearIn(meta.DateTimeOriginal?.value) ||
    yearIn(meta.DateTime?.value) ||
    yearIn(meta.DateTimeDigitized?.value) ||
    yearIn(meta.ImageDate?.value) ||
    yearIn(meta.date?.value);
  const fileYear = yearIn(title);
  const year = metaYear || fileYear;

  return { title, url, year, size: info.size };
}

function searchQuery(wiki, nameEn) {
  // Use wiki disambiguator when present: Rosalía_(singer) → "Rosalía singer"
  const fromWiki = wiki.replace(/_/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  return fromWiki.length > nameEn.length ? fromWiki : nameEn;
}

/** Extra Commons queries for characters that need a better photo than P18/default. */
const SEARCH_OVERRIDES = {
  Sonic_the_Hedgehog: [
    'Sonic the Hedgehog character artwork filetype:bitmap',
    'Sonic the Hedgehog SEGA official filetype:bitmap',
    'Sonic Adventure Sonic filetype:bitmap',
  ],
  YSY_A: [
    'YSY A portrait filetype:bitmap',
    'YSYA cantante filetype:bitmap',
    'YSY A Argentina filetype:bitmap',
  ],
  Duki: [
    'Duki rapero portrait filetype:bitmap',
    'Duki cantante Argentina filetype:bitmap',
    'Duki Mauro Lombardo filetype:bitmap',
  ],
};

function titleLooksWrong(wiki, nameEn, title) {
  const t = String(title || '');
  const w = String(wiki || '');
  const n = String(nameEn || '').toLowerCase();
  // Avoid classic mixups (singer vs poet Rosalía de Castro).
  if (/Rosalía_\(singer\)/i.test(w) && /de\s*Castro/i.test(t)) return true;
  if (/singer/i.test(w) && /de\s*Castro/i.test(t)) return true;
  // Generic wrong-person / non-portrait signals.
  if (/\b(map|flag|coat\s*of\s*arms|diagram|chart|graph|signature|zoo|pantera-de-las-nieves|snow\s*leopard)\b/i.test(t))
    return true;
  // Place named Naranjito (Puerto Rico) ≠ Spain 82 mascot.
  if (/^Naranjito$/i.test(w) && /puerto\s*rico|carretera|pole\s*placement/i.test(t)) return true;
  // Reject obvious non-character namesakes for Thanos / La Pantera searches.
  if (/^Thanos$/i.test(w) && /panoutsakopoulos|theodore/i.test(t)) return true;
  if (/La_Pantera/i.test(w) && /stela|thoth|museo|zoo|nieves/i.test(t)) return true;
  if (/^Mario$/i.test(w) && /adorf/i.test(t)) return true;
  if (/Spider-Man/i.test(w) && /trebl|toy|bricks/i.test(t)) return true;
  if (/Elsa_\(Frozen\)/i.test(w) && /journey|ride|attraction/i.test(t)) return true;
  // Sonic: skip low-quality film stills / logos when replacing.
  if (/Sonic_the_Hedgehog/i.test(w) && /\b(film version|movie poster|logo|wordmark)\b/i.test(t))
    return true;
  // YSY A / Duki: skip text-only promo graphics.
  if (/YSY_A|^Duki$/i.test(w) && /\b(desde el fin|calafate|logo|wordmark|complejo-c|ameri\s*duko|ameri)\b/i.test(t))
    return true;
  if (/^Chris_Rock$/i.test(w) && /pontius/i.test(t)) return true;
  if (/^Pablo_Motos$/i.test(w) && /puente|bridge|duarte|bosch/i.test(t)) return true;
  if (/^Shakira$/i.test(w) && /\bkhan\b/i.test(t)) return true;
  if (/Albert_Einstein/i.test(w) && /college|medicine|sign|campus|yeshiva/i.test(t)) return true;
  // Text / non-portrait scenes mislabeled as the person.
  if (/\b(halftime|scoreboard|wedding of|outside msg|puente|bridge|billboard|stadium sign)\b/i.test(t))
    return true;
  return false;
}

function scoreCandidate(cand, living) {
  let score = cand.source === 'p18' ? 50 : 0;
  if (cand.year != null) {
    if (cand.year >= NOW) score += 80;
    else if (cand.year >= MIN_YEAR_ACTIVE) score += 60;
    else if (cand.year >= MIN_YEAR_FLOOR) score += living ? -40 : 20;
    else if (living) score -= 200; // reject in practice for living/active
    else score += 5;
  } else if (living) {
    score -= 80;
  }
  // Prefer larger originals (proxy for resolution).
  if (cand.size) score += Math.min(40, Math.floor(cand.size / 40000));
  return score;
}

function yearOkForLiving(year) {
  if (year == null) return false;
  return year >= MIN_YEAR_ACTIVE;
}

async function searchCommons(wiki, nameEn) {
  const qBase = searchQuery(wiki, nameEn);
  const overrides = SEARCH_OVERRIDES[wiki] || [];
  const queries = [
    ...overrides,
    `${qBase} filetype:bitmap`,
    `${qBase} ${NOW} filetype:bitmap`,
  ];
  const seen = new Set();
  const titles = [];
  for (const q of queries) {
    const data = await fetchJson(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(q)}`,
    );
    await sleep(800);
    for (const hit of data?.query?.search ?? []) {
      if (seen.has(hit.title) || JUNK.test(hit.title)) continue;
      if (titleLooksWrong(wiki, nameEn, hit.title)) continue;
      seen.add(hit.title);
      titles.push(hit.title);
    }
  }
  return titles;
}

async function candidatesFor(wiki, nameEn) {
  const out = [];
  const qid = await wikiQid(wiki);
  await sleep(200);
  if (qid) {
    const f = await p18(qid);
    await sleep(700);
    if (f && !titleLooksWrong(wiki, nameEn, f)) {
      const info = await fileInfo(f);
      await sleep(700);
      if (info) out.push({ ...info, source: 'p18' });
    }
  }
  for (const title of await searchCommons(wiki, nameEn)) {
    const info = await fileInfo(title);
    await sleep(700);
    if (!info) continue;
    out.push({ ...info, source: 'search' });
  }
  return out;
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'image/*' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2500) throw new Error('tiny-raw');
  fs.writeFileSync(dest, buf);
}

function bake(src, dest) {
  const r = spawnSync(
    FF,
    [
      '-y',
      '-i',
      src,
      '-vf',
      // Square crop from center (no white letterbox pads).
      'scale=640:640:force_original_aspect_ratio=increase,crop=640:640',
      '-q:v',
      '3',
      '-update',
      '1',
      '-frames:v',
      '1',
      dest,
    ],
    { encoding: 'utf8' },
  );
  if (r.status !== 0) throw new Error('ffmpeg');
}

function sampleGrayMean(file) {
  const r = spawnSync(
    FF,
    [
      '-i',
      file,
      '-vf',
      'scale=32:32,format=gray',
      '-frames:v',
      '1',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    { encoding: 'buffer', maxBuffer: 64 * 1024 },
  );
  if (r.status !== 0 || !r.stdout?.length) return null;
  const buf = Buffer.isBuffer(r.stdout) ? r.stdout : Buffer.from(r.stdout);
  if (buf.length < 64) return null;
  let sum = 0;
  let min = 255;
  let max = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const v = buf[i];
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { mean: sum / buf.length, range: max - min };
}

function okImage(file) {
  // Stricter floor: reject tiny / soft deliveries.
  if (!fs.existsSync(file) || fs.statSync(file).size < 18000) return false;
  const r = spawnSync(FF, ['-i', file, '-vf', 'signalstats', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  const log = r.stderr || '';
  const yavg = [...log.matchAll(/YAVG:([0-9.]+)/g)].map((m) => Number(m[1]));
  const ydif = [...log.matchAll(/YDIF:([0-9.]+)/g)].map((m) => Number(m[1]));
  if (yavg.length) {
    const mean = yavg.reduce((a, b) => a + b, 0) / yavg.length;
    if (mean < 18 || mean > 245) return false;
    if (ydif.length) {
      const dif = ydif.reduce((a, b) => a + b, 0) / ydif.length;
      if (dif < 1.2 && fs.statSync(file).size < 25000) return false;
    }
    return true;
  }
  // ffmpeg 9+ may omit signalstats labels — fall back to gray sample.
  const sample = sampleGrayMean(file);
  if (!sample) return false;
  if (sample.mean < 18 || sample.mean > 245) return false;
  if (sample.range < 12 && fs.statSync(file).size < 25000) return false;
  return true;
}

function loadPeople() {
  if (FROM) {
    return JSON.parse(fs.readFileSync(path.join(root, FROM), 'utf8'));
  }
  if (PILOT) {
    return JSON.parse(
      fs.readFileSync(path.join(root, 'scripts/whoami-pilot-candidates.json'), 'utf8'),
    );
  }
  const es = JSON.parse(
    fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'),
  );
  const en = JSON.parse(
    fs.readFileSync(path.join(root, 'frontend/public/data/whoami-en.json'), 'utf8'),
  );
  return es.map((row, i) => ({
    nameEs: row.name,
    nameEn: en[i]?.name || row.name,
    wiki: row.wiki,
    tags: row.tags || [],
    role: row.role || en[i]?.role,
  }));
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  let people = loadPeople();
  if (ONLY) {
    people = people.filter((p) => ONLY.has(p.wiki) || ONLY.has(slugify(p.nameEn)));
  }

  const keptEs = [];
  const keptEn = [];
  const report = {
    kept: [],
    dropped: [],
    needUserPhoto: [],
    at: new Date().toISOString(),
    rules: {
      minYearActive: MIN_YEAR_ACTIVE,
      minYearFloor: MIN_YEAR_FLOOR,
    },
  };

  console.log(
    `people ${people.length}; living/active prefer year >= ${MIN_YEAR_ACTIVE} (floor ${MIN_YEAR_FLOOR})`,
  );

  for (const p of people) {
    const file = `${slugify(p.nameEn)}.jpg`;
    const dest = path.join(outDir, file);
    const raw = path.join(outDir, `_raw_${file}`);
    let done = false;

    const living = (p.tags || []).includes('people') && !(p.tags || []).includes('history');
    const ordered = (await candidatesFor(p.wiki, p.nameEn)).sort(
      (a, b) => scoreCandidate(b, living) - scoreCandidate(a, living),
    );

    for (const cand of ordered) {
      if (titleLooksWrong(p.wiki, p.nameEn, cand.title)) continue;
      // Living/active: require recent year (2024+). No mediocre fill.
      if (living && !yearOkForLiving(cand.year)) continue;
      // Prefer decent originals (bytes proxy for resolution).
      if (cand.size != null && cand.size < 40000) continue;
      try {
        await download(cand.url, raw);
        // Keep original in rescue pool before retouch when baking into test/.
        try {
          fs.copyFileSync(raw, path.join(rescueDir, file));
        } catch {
          /* ignore */
        }
        bake(raw, dest);
        try {
          fs.unlinkSync(raw);
        } catch {
          /* ignore */
        }
        if (!okImage(dest)) {
          try {
            fs.unlinkSync(dest);
          } catch {
            /* ignore */
          }
          continue;
        }

        const rowEs = {
          name: p.nameEs,
          wiki: p.wiki,
          tags: p.tags,
          image: `/portraits/${file}`,
        };
        const rowEn = {
          name: p.nameEn,
          wiki: p.wiki,
          tags: p.tags,
          image: `/portraits/${file}`,
        };
        if (p.role) {
          rowEs.role = p.role;
          rowEn.role = p.role;
        }
        keptEs.push(rowEs);
        keptEn.push(rowEn);
        report.kept.push({
          name: p.nameEs,
          file,
          year: cand.year,
          source: cand.source,
          title: cand.title,
          bytes: fs.statSync(dest).size,
        });
        console.log('KEEP', p.nameEs, cand.year || 'nodate', cand.source, path.basename(cand.title));
        done = true;
        break;
      } catch (e) {
        try {
          if (fs.existsSync(raw)) fs.unlinkSync(raw);
        } catch {
          /* ignore */
        }
        try {
          if (fs.existsSync(dest)) fs.unlinkSync(dest);
        } catch {
          /* ignore */
        }
      }
    }

    if (!done) {
      const reason = living
        ? 'no-good-commons-ask-user'
        : 'no-good-commons';
      report.dropped.push({ name: p.nameEs, wiki: p.wiki, reason });
      if (living) {
        report.needUserPhoto.push({
          name: p.nameEs,
          wiki: p.wiki,
          message: `No encontré una foto buena de ${p.nameEs} (reglas duras). Dámela tú.`,
        });
      }
      console.warn('DROP', p.nameEs, reason);
    }
  }

  if (!NO_BANKS) {
    if (MERGE) {
      // Merge into existing banks (don't wipe the rest).
      const merge = (rel, kept) => {
        const cur = JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
        const dropWikis = new Set([
          ...kept.map((k) => k.wiki),
          ...report.dropped.map((d) => d.wiki),
        ]);
        const next = cur.filter((row) => !dropWikis.has(row.wiki));
        for (const k of kept) next.push(k);
        saveJson(rel, next);
        console.log('merged', rel, '->', next.length);
      };
      merge('frontend/public/data/whoami-es.json', keptEs);
      merge('frontend/public/data/whoami-en.json', keptEn);
      merge('backend/data/whoami-es.json', keptEs);
      merge('backend/data/whoami-en.json', keptEn);
    } else {
      saveJson('frontend/public/data/whoami-es.json', keptEs);
      saveJson('frontend/public/data/whoami-en.json', keptEn);
      saveJson('backend/data/whoami-es.json', keptEs);
      saveJson('backend/data/whoami-en.json', keptEn);
    }
  } else {
    console.log('skip banks (--no-banks); kept files:', keptEs.map((k) => k.image).join(', '));
  }

  // Wipe orphan JPGs not referenced by the banks (skip when baking into test/ or --no-wipe).
  if (!NO_WIPE) {
    const bankEs = JSON.parse(
      fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'),
    );
    const keepFiles = new Set(
      bankEs.map((k) => path.basename(k.image || '')).filter(Boolean),
    );
    for (const name of fs.readdirSync(outDir)) {
      if (!/\.(jpe?g|png|webp)$/i.test(name)) continue;
      if (name.startsWith('_')) continue;
      if (!keepFiles.has(name)) {
        try {
          fs.unlinkSync(path.join(outDir, name));
        } catch {
          /* ignore */
        }
      }
    }
  }

  fs.writeFileSync(
    path.join(root, 'scripts/_commons-rebuild-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(`done keep=${keptEs.length} drop=${report.dropped.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
