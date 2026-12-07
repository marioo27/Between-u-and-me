/**
 * Add fiction Who Am I portraits + append to all 4 banks (keep existing order).
 * Sources: audit rescue bake, then Bing image search (no Wikimedia).
 *
 *   node scripts/add-fiction-portraits-batch.mjs --rescue
 *   node scripts/add-fiction-portraits-batch.mjs --fetch --limit=45
 *   node scripts/add-fiction-portraits-batch.mjs --wire
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const ficcionDir = path.join(portraits, 'ficcion');
const rescueDir = path.join(portraits, '_audit_rescue');
const rawRoot = path.join(portraits, '_raw', 'fiction-batch');

const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Rescue filename → manifest slug */
const RESCUE_MAP = {
  'scarlet-witch.jpg': 'scarlet-witch',
  'naruto.jpg': 'naruto',
  'simba.jpg': 'simba',
  'ariel.jpg': 'ariel',
  'belle.jpg': 'belle',
  'moana.jpg': 'moana',
  'bart-simpson.jpg': 'bart-simpson',
  'homer-simpson.jpg': 'homer-simpson',
  'sonic.jpg': 'sonic',
  'ash-ketchum.jpg': 'ash-ketchum',
  'voldemort.jpg': 'voldemort',
  'buzz.jpg': 'buzz-lightyear',
  'candace.jpg': 'candace',
  'ferb.jpg': 'ferb',
};

/** High-recognition ES audience — slugs not yet in bank */
export const FETCH_PRIORITY = [
  'scarlet-witch',
  'rocket-raccoon',
  'star-lord',
  'gamora',
  'ant-man',
  'hawkeye',
  'winter-soldier',
  'aquaman',
  'flash',
  'catwoman',
  'han-solo',
  'rey',
  'kylo-ren',
  'obi-wan',
  'chewbacca',
  'anna',
  'moana',
  'maui',
  'simba',
  'mufasa',
  'scar',
  'aladdin',
  'jasmine',
  'genie',
  'ariel',
  'belle',
  'mulan',
  'rapunzel',
  'nemo',
  'dory',
  'mike-wazowski',
  'sulley',
  'lightning-mcqueen',
  'wall-e',
  'remy',
  'miguel-coco',
  'joy-inside-out',
  'fiona',
  'donkey',
  'kung-fu-panda',
  'toothless',
  'homer-simpson',
  'bart-simpson',
  'lisa-simpson',
  'patrick-star',
  'squidward',
  'naruto',
  'vegeta',
  'luffy',
  'tanjiro',
  'nezuko',
  'ron-weasley',
  'voldemort',
  'dumbledore',
  'frodo',
  'gandalf',
  'luigi',
  'sonic',
  'link',
  'zelda',
  'phineas',
  'ferb',
  'candace',
  'gru',
  'baymax',
  'jack-skellington',
  'walter-white',
  'saul-goodman',
];

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);

const bySlug = Object.fromEntries(fullManifest().map((e) => [e.slug, e]));

function loadBanks() {
  return BANK_RELS.map((rel) => ({ rel, data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) }));
}

function bankHasSlug(slug) {
  const image = `/portraits/ficcion/${slug}.jpg`;
  const banks = loadBanks();
  return banks[0].data.some((e) => e.image === image);
}

function probeBars(file) {
  const raw = path.join(ficcionDir, `_edge_${path.basename(file)}.raw`);
  const r = spawnSync(
    FF,
    ['-y', '-i', file, '-vf', 'scale=64:64,format=gray', '-frames:v', '1', '-f', 'rawvideo', raw],
    { encoding: 'utf8' },
  );
  if (r.status !== 0 || !fs.existsSync(raw)) return { hasBars: false, top: 0, bot: 63, left: 0, right: 63 };
  const b = fs.readFileSync(raw);
  try {
    fs.unlinkSync(raw);
  } catch {
    /* ignore */
  }
  const w = 64;
  const h = 64;
  const rowMean = (y) => {
    let s = 0;
    for (let x = 0; x < w; x += 1) s += b[y * w + x];
    return s / w;
  };
  const colMean = (x) => {
    let s = 0;
    for (let y = 0; y < h; y += 1) s += b[y * w + x];
    return s / h;
  };
  let mid = 0;
  let n = 0;
  for (let y = 16; y < 48; y += 1) {
    for (let x = 16; x < 48; x += 1) {
      mid += b[y * w + x];
      n += 1;
    }
  }
  mid /= n;
  const isBar = (edge) =>
    (edge > 235 && Math.abs(edge - mid) > 25) || (edge < 22 && Math.abs(mid - edge) > 25);
  let top = 0;
  while (top < 18 && isBar(rowMean(top))) top += 1;
  let bot = h - 1;
  while (bot > 46 && isBar(rowMean(bot))) bot -= 1;
  let left = 0;
  while (left < 18 && isBar(colMean(left))) left += 1;
  let right = w - 1;
  while (right > 46 && isBar(colMean(right))) right -= 1;
  return { hasBars: top > 0 || bot < h - 1 || left > 0 || right < w - 1, top, bot, left, right };
}

function bakeOne(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const edges = probeBars(src);
  let vf =
    'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2';
  if (edges.hasBars) {
    const ww = (edges.right - edges.left + 1) / 64;
    const hh = (edges.bot - edges.top + 1) / 64;
    const x = edges.left / 64;
    const y = edges.top / 64;
    if (ww >= 0.55 && hh >= 0.55) {
      vf = `crop=iw*${ww.toFixed(4)}:ih*${hh.toFixed(4)}:iw*${x.toFixed(4)}:ih*${y.toFixed(4)},scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2`;
    }
  }
  const tmp = `${dest}.tmp.jpg`;
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-q:v', '3', '-update', '1', '-frames:v', '1', tmp], {
    encoding: 'utf8',
  });
  if (r.status !== 0 || !fs.existsSync(tmp) || fs.statSync(tmp).size < 8000) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
    return false;
  }
  fs.renameSync(tmp, dest);
  return true;
}

function rescueBake() {
  fs.mkdirSync(ficcionDir, { recursive: true });
  let ok = 0;
  for (const [file, slug] of Object.entries(RESCUE_MAP)) {
    const src = path.join(rescueDir, file);
    const dest = path.join(ficcionDir, `${slug}.jpg`);
    if (!fs.existsSync(src)) {
      console.warn('MISS rescue', file);
      continue;
    }
    if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) {
      console.log('SKIP exists', slug);
      ok += 1;
      continue;
    }
    if (bakeOne(src, dest)) {
      console.log('RESCUE OK', slug);
      ok += 1;
    } else {
      console.warn('RESCUE FAIL', slug);
    }
  }
  // frodo from rescue if slug matches
  const frodoSrc = path.join(rescueDir, 'frodo.jpg');
  if (fs.existsSync(frodoSrc) && bakeOne(frodoSrc, path.join(ficcionDir, 'frodo.jpg'))) {
    console.log('RESCUE OK', 'frodo');
    ok += 1;
  }
  console.log('rescue baked', ok);
}

const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom\.com|static-cdn\.jtvnw|yt3\.ggpht|pinimg|redd\.it|deviantart|artstation|imgur\.com|giphy|tenor\.com|beatapraska|imagenmia|seaart|firefly|alamy|shutterstock|depositphotos|wixmp/i;
const BLOCK_PATH =
  /avatar|fanart|ai[-_]?generat|midjourney|stable[-_]?diffusion|cosplay|lego|funko|plush|screenshot-ui/i;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      Referer: 'https://www.bing.com/',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct && !ct.includes('image') && !ct.includes('octet-stream') && !ct.includes('webp')) {
    throw new Error(`not image: ${ct}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 12_000) throw new Error(`too small ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function parseMurls(html) {
  const normalized = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const out = [];
  const re = /"murl"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(normalized))) out.push(m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
  return [...new Set(out)];
}

function queriesFor(entry) {
  const n = entry.name;
  const franchise = entry.roleEs || entry.roleEn || '';
  return [
    `"${n}" ${franchise} movie still face`,
    `"${n}" ${franchise} official still`,
    `${n} ${franchise} character close-up photo`,
    `${n} ${franchise} production still -cosplay -fanart -lego`,
  ];
}

function scoreUrl(url, name) {
  let score = 0;
  try {
    const u = new URL(url);
    if (BLOCK_HOST.test(u.hostname) || BLOCK_HOST.test(url) || BLOCK_PATH.test(url)) return -1000;
    const tokens = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);
    const pathLow = decodeURIComponent(url).toLowerCase();
    for (const t of tokens) if (pathLow.includes(t)) score += 20;
    if (
      /marca|disney|marvel|warner|lucasfilm|pixar|imdb|netflix|hbomax|hulu|dreamworks|nickelodeon|cartoonnetwork|toei|crunchyroll|hollywoodreporter|deadline|variety|getty|people\.com|entertainmentweekly/i.test(
        url,
      )
    )
      score += 40;
    if (/\.(jpe?g)(\?|$)/i.test(url)) score += 5;
    if (/maxresdefault|hqdefault/i.test(url)) score -= 20;
  } catch {
    return -1000;
  }
  return score;
}

async function bingMurls(query) {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(query)}&first=0&count=35&qft=+filterui:photo-photo&adlt=moderate`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`bing ${res.status}`);
  return parseMurls(await res.text());
}

async function candidatesFor(entry) {
  const seen = new Set();
  const scored = [];
  for (const q of queriesFor(entry)) {
    try {
      for (const u of await bingMurls(q)) {
        if (seen.has(u)) continue;
        seen.add(u);
        const s = scoreUrl(u, entry.name);
        if (s > -1000) scored.push({ url: u, score: s });
      }
    } catch (e) {
      console.warn('BINGFAIL', entry.slug, e.message);
    }
    await sleep(300 + Math.floor(Math.random() * 300));
    if (scored.length >= 35) break;
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

async function fetchBatch() {
  const limit = args.limit ? Number(args.limit) : 50;
  const slugs = FETCH_PRIORITY.filter((slug) => {
    const dest = path.join(ficcionDir, `${slug}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) return false;
    if (bankHasSlug(slug)) return false;
    return bySlug[slug];
  }).slice(0, limit);

  fs.mkdirSync(rawRoot, { recursive: true });
  console.log('fetch jobs', slugs.length);
  const report = { ok: [], fail: [] };

  for (const slug of slugs) {
    const e = bySlug[slug];
    const dest = path.join(ficcionDir, `${slug}.jpg`);
    const dir = path.join(rawRoot, slug);
    fs.mkdirSync(dir, { recursive: true });
    console.log('SEARCH', e.name, e.roleEs);
    const urls = await candidatesFor(e);
    if (!urls.length) {
      report.fail.push({ slug, reason: 'no_urls' });
      continue;
    }
    let baked = false;
    for (let i = 0; i < Math.min(urls.length, 12); i++) {
      const { url, score } = urls[i];
      const rawPath = path.join(dir, `c${i + 1}.img`);
      try {
        await download(url, rawPath);
        if (bakeOne(rawPath, dest)) {
          fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score }, null, 2));
          console.log('OK', slug, score, url.slice(0, 100));
          report.ok.push(slug);
          baked = true;
          break;
        }
      } catch (err) {
        console.warn('try', slug, i + 1, err.message);
      }
    }
    if (!baked) report.fail.push({ slug, reason: 'no_passing_bake' });
    await sleep(500);
  }

  const outPath = path.join(root, 'scripts/_fiction-batch-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
  console.log('report', outPath, report.ok.length, 'ok', report.fail.length, 'fail');
}

function wikiFromName(name) {
  return name.replace(/\s+/g, '_');
}

function wireBanks() {
  const banks = loadBanks();
  const existingImages = new Set(banks[0].data.map((e) => e.image));
  const toAdd = [];

  for (const slug of Object.keys(bySlug)) {
    const e = bySlug[slug];
    if (e.bucket !== 'ficcion') continue;
    const image = `/portraits/ficcion/${slug}.jpg`;
    const abs = path.join(ficcionDir, `${slug}.jpg`);
    if (!fs.existsSync(abs) || fs.statSync(abs).size < 8000) continue;
    if (existingImages.has(image)) continue;
    toAdd.push({ e, image });
  }

  // manifest fiction order
  const ficOrder = fullManifest()
    .filter((x) => x.bucket === 'ficcion')
    .map((x) => x.slug);
  toAdd.sort((a, b) => ficOrder.indexOf(a.e.slug) - ficOrder.indexOf(b.e.slug));

  if (!toAdd.length) {
    console.log('wire: nothing new');
    return [];
  }

  for (const { rel, data } of banks) {
    const isEn = rel.includes('whoami-en');
    for (const { e, image } of toAdd) {
      const name = isEn ? e.nameEn || e.name : e.name;
      const role = isEn ? e.roleEn : e.roleEs;
      data.push({
        name,
        wiki: wikiFromName(name),
        tags: e.tags,
        image,
        role,
      });
    }
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  }

  console.log(
    'wired',
    toAdd.length,
    toAdd.map((x) => x.e.name).join(', '),
  );
  return toAdd.map((x) => x.e);
}

if (args.rescue) rescueBake();
if (args.fetch) await fetchBatch();
if (args.wire || args.rescue) wireBanks();

if (!args.rescue && !args.fetch && !args.wire) {
  console.log('Usage: --rescue | --fetch [--limit=N] | --wire');
}