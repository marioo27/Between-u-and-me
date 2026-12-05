/**
 * Bake local /portraits/*.jpg for Who Am I entries that lack `image`.
 * Wikipedia summary thumb → ffmpeg shoulders-up square. Syncs ES/EN front+back.
 *
 * Usage: node scripts/bake-missing-whoami-portraits.mjs [--limit=N] [--offset=N] [--only=wiki1,wiki2]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (party-game; missing portrait bake; contact: local-dev)';
const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Override bad / ambiguous wiki keys before resolve. */
const WIKI_FIX = {
  'Timon_(The_Lion_King)': 'Timon',
  Pumbaa: 'Timon_and_Pumbaa',
  'Sheldon_J._Plankton': 'Plankton_(SpongeBob_SquarePants)',
  'Flounder_(The_Little_Mermaid)': 'Flounder_(Disney_character)',
  Flounder: 'Flounder_(Disney_character)',
  Totoro: 'My_Neighbor_Totoro',
  Indiana_Jones: 'Indiana_Jones_(character)',
  Doc_Brown: 'Emmett_Brown',
  'Bluey_(character)': 'Bluey_(TV_series)',
  Mega_Man: 'Mega_Man_(character)',
  Thomas_Shelby: 'Tommy_Shelby',
  'Young-hee_(Squid_Game)': 'Young-hee',
  Toothless: 'Toothless_(How_to_Train_Your_Dragon)',
  Alex_the_Lion: 'Alex_(Madagascar)',
  King_Julien_XIII: 'King_Julien',
  "Howl_(Howl's_Moving_Castle)": 'Howl%27s_Moving_Castle',
  Calcifer: 'Calcifer',
  "Jiji_(Kiki's_Delivery_Service)": 'Jiji_(character)',
  Carl_Johnson: 'Carl_Johnson_(Grand_Theft_Auto)',
  "M&M's_(characters)": "M&M's",
  'Juan_Valdez_(character)': 'Juan_Valdez',
  Dumbo: 'Dumbo_(character)',
  'Lumiere_(Beauty_and_the_Beast)': 'Lumière_(Beauty_and_the_Beast)',
};

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const OFFSET = args.offset ? Number(args.offset) : 0;
const ONLY = args.only
  ? new Set(
      String(args.only)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
  : null;
const FORCE = !!args.force;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function load(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function save(rel, data) {
  const dest = path.join(root, rel);
  const tmp = `${dest}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, dest);
}

function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 60);
}

function cleanUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return String(url).split('?')[0];
  }
}

function upgradeThumb(url) {
  const cleaned = cleanUrl(url);
  if (!cleaned) return null;
  // 800px often 400s on commons thumbs; 500 is usually safe.
  return cleaned.replace(/\/(\d{2,4})px-/i, '/500px-');
}

async function fetchJson(url, attempt = 0) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: ctrl.signal,
    });
    if ((res.status === 429 || res.status === 503) && attempt < 4) {
      clearTimeout(timer);
      await sleep(2000 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function pickImage(data) {
  if (!data || data.type === 'disambiguation') return null;
  // Prefer mid-size thumbs (full originals are huge and often hang).
  const thumb = upgradeThumb(data.thumbnail?.source);
  if (thumb) return thumb;
  const original = cleanUrl(data.originalimage?.source);
  if (original && !/\.svg(\?|$)/i.test(original)) return original;
  return null;
}

async function resolveRemote(wiki) {
  const key = WIKI_FIX[wiki] ?? wiki;
  for (const host of ['en.wikipedia.org', 'es.wikipedia.org']) {
    const data = await fetchJson(
      `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(key)}`,
    );
    const url = pickImage(data);
    if (url) return url;
  }
  for (const lang of ['en', 'es']) {
    const data = await fetchJson(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail|original&pithumbsize=800&titles=${encodeURIComponent(
        key.replace(/_/g, ' '),
      )}`,
    );
    const page = Object.values(data?.query?.pages ?? {})[0];
    const url =
      upgradeThumb(page?.thumbnail?.source) ??
      cleanUrl(page?.original?.source) ??
      null;
    if (url) return url;
  }
  return null;
}

async function download(url, dest, attempt = 0) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': UA,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: ctrl.signal,
    });
    if ((res.status === 429 || res.status === 503) && attempt < 6) {
      clearTimeout(timer);
      await sleep(3000 * (attempt + 1));
      return download(url, dest, attempt + 1);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const head = buf.subarray(0, 40).toString('utf8').toLowerCase();
    if (head.includes('<!doctype') || head.includes('<html')) throw new Error('HTML');
    if (buf.length < 2500) throw new Error(`too small (${buf.length})`);
    fs.writeFileSync(dest, buf);
    return buf.length;
  } catch (err) {
    if (err?.name === 'AbortError') throw new Error('timeout');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function ffmpegCrop(src, dest) {
  const r = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      src,
      '-vf',
      'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-ow)/2:0',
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
  if (r.status !== 0) throw new Error(r.stderr?.slice(-350) || 'ffmpeg fail');
}

function portraitQualityOk(file) {
  const size = fs.statSync(file).size;
  if (size < 9000) return { ok: false, reason: `tiny ${size}` };
  const r = spawnSync(
    'ffmpeg',
    ['-i', file, '-vf', 'signalstats', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const log = `${r.stderr || ''}`;
  const yavg = [...log.matchAll(/YAVG:([0-9.]+)/g)].map((m) => Number(m[1]));
  if (!yavg.length) return { ok: true, reason: 'no-stats' };
  const mean = yavg.reduce((a, b) => a + b, 0) / yavg.length;
  if (mean < 18) return { ok: false, reason: `near-black mean=${mean.toFixed(1)}` };
  if (mean > 248) return { ok: false, reason: `near-white mean=${mean.toFixed(1)}` };
  return { ok: true, reason: `mean=${mean.toFixed(1)}` };
}

function patchBanks(wiki, imagePath) {
  for (const rel of BANK_RELS) {
    const data = load(rel);
    for (const row of data) {
      if (row.wiki === wiki) row.image = imagePath;
    }
    save(rel, data);
  }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const es = load('frontend/public/data/whoami-es.json');
  const en = load('frontend/public/data/whoami-en.json');

  const missing = [];
  for (let i = 0; i < es.length; i += 1) {
    const row = es[i];
    if (ONLY && !ONLY.has(row.wiki) && !ONLY.has(slugify(en[i]?.name || row.name))) {
      continue;
    }
    if (!FORCE && row.image && String(row.image).startsWith('/portraits/')) {
      const file = path.basename(row.image);
      if (fs.existsSync(path.join(outDir, file))) continue;
    }
    if (!FORCE && row.image && String(row.image).startsWith('/portraits/')) continue;
    missing.push({
      index: i,
      wiki: row.wiki,
      esName: row.name,
      enName: en[i]?.name || row.name,
    });
  }

  const slice = missing.slice(OFFSET, OFFSET + (Number.isFinite(LIMIT) ? LIMIT : missing.length));
  console.log(`candidates ${missing.length}; processing ${slice.length} (offset ${OFFSET})`);

  let ok = 0;
  let fail = 0;
  const failures = [];

  for (const item of slice) {
    const file = `${slugify(item.enName)}.jpg`;
    const dest = path.join(outDir, file);
    const raw = path.join(outDir, `_raw_${file}`);
    try {
      if (!FORCE && fs.existsSync(dest) && fs.statSync(dest).size >= 8000) {
        patchBanks(item.wiki, `/portraits/${file}`);
        console.log('KEEP', item.esName, file);
        ok += 1;
        continue;
      }
      const remote = await resolveRemote(item.wiki);
      await sleep(400);
      if (!remote) throw new Error('no wiki image');
      await download(remote, raw);
      ffmpegCrop(raw, dest);
      try {
        fs.unlinkSync(raw);
      } catch {
        /* ignore */
      }
      if (!fs.existsSync(dest)) throw new Error('no output');
      const q = portraitQualityOk(dest);
      if (!q.ok) {
        try {
          fs.unlinkSync(dest);
        } catch {
          /* ignore */
        }
        throw new Error(`quality ${q.reason}`);
      }
      patchBanks(item.wiki, `/portraits/${file}`);
      console.log('OK', item.esName, file, q.reason);
      ok += 1;
    } catch (e) {
      fail += 1;
      failures.push(`${item.esName}: ${e.message}`);
      console.warn('FAIL', item.esName, e.message);
      try {
        if (fs.existsSync(raw)) fs.unlinkSync(raw);
      } catch {
        /* ignore */
      }
    }
  }

  const esAfter = load('frontend/public/data/whoami-es.json');
  const withLocal = esAfter.filter(
    (c) => c.image && String(c.image).startsWith('/portraits/'),
  ).length;
  console.log(`\ndone ok=${ok} fail=${fail}; local images now ${withLocal}/${esAfter.length}`);
  if (failures.length) {
    console.log('failures (first 80):\n' + failures.slice(0, 80).join('\n'));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
