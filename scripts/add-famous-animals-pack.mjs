/**
 * Famous real animals pack for Who Am I (append-only to all 4 banks).
 *
 *   node scripts/add-famous-animals-pack.mjs --fetch
 *   node scripts/add-famous-animals-pack.mjs --wire
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const animalesDir = path.join(root, 'frontend/public/portraits/animales');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'animals-pack');

const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Closed list — only Mario-approved animals. */
export const FAMOUS_ANIMALS = [
  {
    slug: 'paul-the-octopus',
    nameEs: 'Pulpo Paul',
    nameEn: 'Paul the Octopus',
    wiki: 'Paul_the_Octopus',
    roleEs: 'pulpo',
    roleEn: 'octopus',
    tags: ['animals', 'famous'],
    queries: [
      'Paul the Octopus World Cup 2010 photo',
      'Pulpo Paul Alemania foto prensa',
      'Paul the Octopus Oberhausen aquarium',
    ],
  },
  {
    slug: 'laika',
    nameEs: 'Laika',
    nameEn: 'Laika',
    wiki: 'Laika_(dog)',
    roleEs: 'perro espacial',
    roleEn: 'space dog',
    tags: ['animals', 'famous'],
    queries: [
      'Laika space dog Soviet photo',
      'Laika Sputnik 2 dog photograph',
      'Laika perro espacial foto histórica',
    ],
  },
  {
    slug: 'chu-lin',
    nameEs: 'Chulín',
    nameEn: 'Chu-Lin',
    wiki: 'Chu-Lin',
    roleEs: 'oso panda',
    roleEn: 'giant panda',
    tags: ['animals', 'famous'],
    queries: [
      'Chu-Lin panda Zoo Madrid foto',
      'Chulín oso panda Madrid photograph',
      'Chu-Lin giant panda Madrid zoo',
    ],
  },
  {
    slug: 'punch',
    nameEs: 'Punch',
    nameEn: 'Punch',
    wiki: 'Punch_(monkey)',
    roleEs: 'mono',
    roleEn: 'monkey',
    tags: ['animals', 'famous'],
    queries: [
      'Punch-kun macaque Ichikawa zoo plush',
      'Punch monkey TikTok orangutan plush photo',
      'Punch-kun Japanese macaque zoo photo',
    ],
  },
  {
    slug: 'koko',
    nameEs: 'Koko',
    nameEn: 'Koko',
    wiki: 'Koko_(gorilla)',
    roleEs: 'gorila',
    roleEn: 'gorilla',
    tags: ['animals', 'famous'],
    queries: [
      'Koko gorilla sign language photo',
      'Koko the gorilla Francine Patterson photograph',
      'Koko gorila foto prensa',
    ],
  },
];

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);

const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom\.com|static-cdn\.jtvnw|yt3\.ggpht|pinimg|redd\.it|deviantart|artstation|imgur\.com|giphy|tenor\.com|alamy|shutterstock|depositphotos|wixmp|seaart|midjourney/i;
const BLOCK_PATH = /avatar|fanart|ai[-_]?generat|midjourney|stable[-_]?diffusion|cosplay|lego|funko/i;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadBanks() {
  return BANK_RELS.map((rel) => ({ rel, data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) }));
}

function probeBars(file) {
  const raw = path.join(animalesDir, `_edge_${path.basename(file)}.raw`);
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

function scoreUrl(url, entry) {
  let score = 0;
  try {
    const u = new URL(url);
    if (BLOCK_HOST.test(u.hostname) || BLOCK_HOST.test(url) || BLOCK_PATH.test(url)) return -1000;
    const tokens = `${entry.nameEs} ${entry.nameEn} ${entry.slug}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/[\s-]+/)
      .filter((t) => t.length > 2);
    const pathLow = decodeURIComponent(url).toLowerCase();
    for (const t of tokens) if (pathLow.includes(t)) score += 20;
    if (
      /getty|reuters|apnews|bbc|elpais|abc\.es|zoomadrid|nationalgeographic|nasa|esa|time\.com|people\.com|euronews/i.test(
        url,
      )
    )
      score += 40;
    if (/\.(jpe?g)(\?|$)/i.test(url)) score += 5;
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
  for (const q of entry.queries) {
    try {
      for (const u of await bingMurls(q)) {
        if (seen.has(u)) continue;
        seen.add(u);
        const s = scoreUrl(u, entry);
        if (s > -1000) scored.push({ url: u, score: s });
      }
    } catch (e) {
      console.warn('BINGFAIL', entry.slug, e.message);
    }
    await sleep(300 + Math.floor(Math.random() * 300));
    if (scored.length >= 40) break;
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

async function fetchBatch() {
  fs.mkdirSync(animalesDir, { recursive: true });
  fs.mkdirSync(rawRoot, { recursive: true });
  const report = { ok: [], fail: [] };

  for (const entry of FAMOUS_ANIMALS) {
    const dest = path.join(animalesDir, `${entry.slug}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) {
      console.log('SKIP exists', entry.slug);
      report.ok.push(entry.slug);
      continue;
    }
    const dir = path.join(rawRoot, entry.slug);
    fs.mkdirSync(dir, { recursive: true });
    console.log('SEARCH', entry.nameEs);
    const urls = await candidatesFor(entry);
    if (!urls.length) {
      report.fail.push({ slug: entry.slug, reason: 'no_urls' });
      continue;
    }
    let baked = false;
    for (let i = 0; i < Math.min(urls.length, 14); i += 1) {
      const { url, score } = urls[i];
      const rawPath = path.join(dir, `c${i + 1}.img`);
      try {
        await download(url, rawPath);
        if (bakeOne(rawPath, dest)) {
          fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score }, null, 2));
          console.log('OK', entry.slug, score, url.slice(0, 120));
          report.ok.push(entry.slug);
          baked = true;
          break;
        }
      } catch (err) {
        console.warn('try', entry.slug, i + 1, err.message);
      }
    }
    if (!baked) report.fail.push({ slug: entry.slug, reason: 'no_passing_bake' });
    await sleep(500);
  }

  const outPath = path.join(root, 'scripts/_animals-pack-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
  console.log('report', outPath, report.ok.length, 'ok', report.fail.length, 'fail');
}

function wireBanks() {
  const banks = loadBanks();
  const existingWiki = new Set(banks[0].data.map((e) => e.wiki));
  const toAdd = [];

  for (const entry of FAMOUS_ANIMALS) {
    const image = `/portraits/animales/${entry.slug}.jpg`;
    const abs = path.join(animalesDir, `${entry.slug}.jpg`);
    if (!fs.existsSync(abs) || fs.statSync(abs).size < 8000) {
      console.warn('SKIP wire missing portrait', entry.slug);
      continue;
    }
    if (existingWiki.has(entry.wiki)) {
      console.log('SKIP wire already in bank', entry.wiki);
      continue;
    }
    toAdd.push({ entry, image });
  }

  if (!toAdd.length) {
    console.log('wire: nothing new');
    return;
  }

  for (const { rel, data } of banks) {
    const isEn = rel.includes('whoami-en');
    for (const { entry, image } of toAdd) {
      data.push({
        name: isEn ? entry.nameEn : entry.nameEs,
        wiki: entry.wiki,
        tags: entry.tags,
        image,
        role: isEn ? entry.roleEn : entry.roleEs,
      });
    }
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  }

  console.log(
    'wired',
    toAdd.length,
    toAdd.map((x) => x.entry.nameEs).join(', '),
  );
}

if (args.fetch) await fetchBatch();
if (args.wire) wireBanks();

if (!args.fetch && !args.wire) {
  console.log('Usage: --fetch | --wire');
}
