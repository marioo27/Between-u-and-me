/**
 * Bake local /portraits/*.jpg for Who Am I entries that lack `image`.
 * Wikipedia summary thumb → ffmpeg shoulders-up square. Syncs ES/EN front+back.
 *
 * Usage: node scripts/bake-missing-whoami-portraits.mjs [--limit=N] [--offset=N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (party-game; missing portrait bake)';
const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const OFFSET = args.offset ? Number(args.offset) : 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function load(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function save(rel, data) {
  fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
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

function upgradeThumb(url) {
  if (!url) return null;
  return url.replace(/\/(\d{2,4})px-/i, '/800px-');
}

async function fetchJson(url, attempt = 0) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if ((res.status === 429 || res.status === 503) && attempt < 7) {
    await sleep(2500 * (attempt + 1));
    return fetchJson(url, attempt + 1);
  }
  if (!res.ok) return null;
  return res.json();
}

async function resolveRemote(wiki) {
  for (const host of ['en.wikipedia.org', 'es.wikipedia.org']) {
    const data = await fetchJson(
      `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(wiki)}`,
    );
    if (!data || data.type === 'disambiguation') continue;
    const url =
      upgradeThumb(data.originalimage?.source) ??
      upgradeThumb(data.thumbnail?.source) ??
      data.originalimage?.source ??
      data.thumbnail?.source ??
      null;
    if (url && !/\.svg(\?|$)/i.test(url)) return url;
  }
  for (const lang of ['en', 'es']) {
    const data = await fetchJson(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|original&pithumbsize=800&titles=${encodeURIComponent(
        wiki.replace(/_/g, ' '),
      )}`,
    );
    const page = Object.values(data?.query?.pages ?? {})[0];
    const url = page?.original?.source ?? page?.thumbnail?.source ?? null;
    if (url && !/\.svg(\?|$)/i.test(url)) return upgradeThumb(url) ?? url;
  }
  return null;
}

async function download(url, dest, attempt = 0) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'image/*,*/*' },
    redirect: 'follow',
  });
  if (res.status === 429 && attempt < 6) {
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
    if (row.image && String(row.image).startsWith('/portraits/')) {
      const file = path.basename(row.image);
      if (fs.existsSync(path.join(outDir, file))) continue;
    }
    if (row.image && String(row.image).startsWith('/portraits/')) continue;
    missing.push({ index: i, wiki: row.wiki, esName: row.name, enName: en[i]?.name || row.name });
  }

  const slice = missing.slice(OFFSET, OFFSET + (Number.isFinite(LIMIT) ? LIMIT : missing.length));
  console.log(`missing ${missing.length}; processing ${slice.length} (offset ${OFFSET})`);

  let ok = 0;
  let fail = 0;
  const failures = [];

  for (const item of slice) {
    const file = `${slugify(item.enName)}.jpg`;
    const dest = path.join(outDir, file);
    const raw = path.join(outDir, `_raw_${file}`);
    try {
      if (fs.existsSync(dest) && fs.statSync(dest).size >= 8000) {
        patchBanks(item.wiki, `/portraits/${file}`);
        console.log('KEEP', item.esName, file);
        ok += 1;
        continue;
      }
      const remote = await resolveRemote(item.wiki);
      await sleep(900);
      if (!remote) throw new Error('no wiki image');
      await download(remote, raw);
      ffmpegCrop(raw, dest);
      try {
        fs.unlinkSync(raw);
      } catch {
        /* ignore */
      }
      if (!fs.existsSync(dest) || fs.statSync(dest).size < 5000) {
        throw new Error('output too small');
      }
      patchBanks(item.wiki, `/portraits/${file}`);
      console.log('OK', item.esName, file);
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
    console.log('failures (first 40):\n' + failures.slice(0, 40).join('\n'));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
