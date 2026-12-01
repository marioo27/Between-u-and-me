/**
 * Bake portrait URLs into whoami banks + download local copies when possible.
 * Prefer local `/portraits/*.jpg`; fall back to Wikimedia URL in `image`.
 *
 * Usage: node scripts/resolve-whoami-portraits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const UA = 'BetweenUandMe/1.0 (https://github.com/; party-game portrait bake)';

const NAME_WIKI_FIX = {
  'Phineas Flynn': 'Phineas_Flynn',
  'Ferb Fletcher': 'Ferb_Fletcher',
  'Perry el Ornitorrinco': 'Perry_the_Platypus',
  'Perry the Platypus': 'Perry_the_Platypus',
  'Candace Flynn': 'Candace_Flynn',
  Gumball: 'Gumball_Watterson',
  Darwin: 'Darwin_Watterson',
  Billy: 'List_of_Grim_&_Evil_characters',
  Mandy: 'List_of_Grim_&_Evil_characters',
  Mulan: 'Fa_Mulan',
  Rapunzel: 'Rapunzel_(Tangled)',
  'Harry Potter': 'Harry_Potter_(character)',
  Rosalía: 'Rosalía_(singer)',
  Aladdín: 'Aladdin_(Disney_character)',
  Aladdin: 'Aladdin_(Disney_character)',
  Moana: 'Moana_(character)',
  Stitch: 'Stitch_(Lilo_&_Stitch)',
  'Finn el humano': 'Finn_the_Human',
  'Finn the Human': 'Finn_the_Human',
  'Jake el perro': 'Jake_the_Dog',
  'Jake the Dog': 'Jake_the_Dog',
  'Bob Esponja': 'SpongeBob_SquarePants_(character)',
  SpongeBob: 'SpongeBob_SquarePants_(character)',
  Simba: 'Simba_(The_Lion_King)',
};

function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function upgradeThumb(url) {
  if (!url) return null;
  return url.replace(/\/(\d{2,4})px-/i, '/640px-');
}

async function fetchJson(url, attempt = 0) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (res.status === 429 && attempt < 6) {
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
    if (url) return url;
  }
  // Action API pageimages as backup
  for (const lang of ['en', 'es']) {
    const data = await fetchJson(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail|original&pithumbsize=640&titles=${encodeURIComponent(wiki.replace(/_/g, ' '))}`,
    );
    const pages = data?.query?.pages;
    if (!pages) continue;
    const page = Object.values(pages)[0];
    const url = page?.original?.source ?? page?.thumbnail?.source ?? null;
    if (url) return upgradeThumb(url) ?? url;
  }
  return null;
}

async function download(url, dest, attempt = 0) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (res.status === 429 && attempt < 5) {
    await sleep(3000 * (attempt + 1));
    return download(url, dest, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 400) throw new Error('too small');
  fs.writeFileSync(dest, buf);
}

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function saveJson(rel, data) {
  fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

const outDir = path.join(root, 'frontend/public/portraits');
fs.mkdirSync(outDir, { recursive: true });

const es = loadJson('frontend/public/data/whoami-es.json');
const en = loadJson('frontend/public/data/whoami-en.json');

const results = [];
for (let i = 0; i < es.length; i += 1) {
  const rowEs = es[i];
  const rowEn = en[i];
  const wiki =
    NAME_WIKI_FIX[rowEs.name] || NAME_WIKI_FIX[rowEn?.name] || rowEs.wiki;

  const fileBase = slugify(rowEn?.name || rowEs.name);
  const existingLocal =
    ['.jpg', '.jpeg', '.png', '.webp', '.svg'].
      map((ext) => path.join(outDir, `${fileBase}${ext}`)).
      find((p) => fs.existsSync(p) && fs.statSync(p).size >= 400) ?? null;

  let remote = typeof rowEs.image === 'string' && rowEs.image.startsWith('http') ? rowEs.image : null;

  // Keep curated local files; only hit Wikipedia when nothing local yet.
  if (!existingLocal) {
    const resolved = await resolveRemote(wiki);
    if (resolved) remote = resolved;
    await sleep(600);
  }

  let abs = existingLocal;
  if (!abs && remote) {
    const isSvg = /\.svg(\?|$)/i.test(remote);
    abs = path.join(outDir, `${fileBase}${isSvg ? '.svg' : '.jpg'}`);
    try {
      await download(remote, abs);
      await sleep(400);
    } catch (e) {
      console.warn(`download fail ${rowEs.name}: ${e.message}`);
      abs = null;
    }
  }

  const localOk = !!(abs && fs.existsSync(abs) && fs.statSync(abs).size >= 400);
  const localPath = localOk ? `/portraits/${path.basename(abs)}` : null;
  rowEs.wiki = wiki;
  rowEn.wiki = wiki;
  if (localOk && localPath) {
    rowEs.image = localPath;
    rowEn.image = localPath;
  } else if (remote) {
    rowEs.image = remote;
    rowEn.image = remote;
  } else {
    delete rowEs.image;
    delete rowEn.image;
  }

  const ok = !!(rowEs.image);
  results.push({ name: rowEs.name, ok, local: localOk });
  console.log(`${ok ? (localOk ? 'LOCAL' : 'REMOTE') : 'FAIL'} ${rowEs.name}`);
}

saveJson('frontend/public/data/whoami-es.json', es);
saveJson('frontend/public/data/whoami-en.json', en);
saveJson('backend/data/whoami-es.json', es);
saveJson('backend/data/whoami-en.json', en);

const fail = results.filter((r) => !r.ok);
const local = results.filter((r) => r.local);
console.log(`\nimage field: ${results.length - fail.length}/${results.length}; local files: ${local.length}`);
if (fail.length) {
  console.log('Missing:', fail.map((f) => f.name).join(', '));
  process.exitCode = 1;
}
