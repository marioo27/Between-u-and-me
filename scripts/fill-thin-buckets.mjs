/**
 * Fill thin Who Am I buckets via Bing press / production stills.
 * Soft balance — not the full 400.
 *
 *   node scripts/fill-thin-buckets.mjs
 *   node scripts/fill-thin-buckets.mjs --only=musica,ficcion
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const rawRoot = path.join(portraits, '_raw', 'thin');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

/** Soft “a bit of everything” priority — not the whole manifest */
const PRIORITY = {
  musica: [
    'rosalia',
    'bad-bunny',
    'drake',
    'beyonce',
    'karol-g',
    'j-balvin',
    'quevedo',
    'aitana',
    'eminem',
    'olivia-rodrigo',
    'doja-cat',
    'bruno-mars',
    'c-tangana',
    'bizarrap',
    'miley-cyrus',
    'maluma',
    'daddy-yankee',
    'nathy-peluso',
  ],
  deporte: [
    'rafael-nadal',
    'carlos-alcaraz',
    'kylian-mbappe',
    'erling-haaland',
    'vinicius-jr',
    'lamine-yamal',
    'fernando-alonso',
    'max-verstappen',
    'carlos-sainz',
    'pedri',
    'alexia-putellas',
    'anders-iniesta',
    'pau-gasol',
    'jude-bellingham',
    'robert-lewandowski',
    'aitana-bonmati',
    'charles-leclerc',
  ],
  actores: [
    'sydney-sweeney',
    'pedro-alonso',
    'alvaro-morte',
    'miguel-angel-silvestre',
    'ester-exposito',
    'mario-casas',
    'blanca-suarez',
  ],
  otros: ['audrey-hepburn', 'letizia', 'papa-francisco'],
  ficcion: [
    'spider-man',
    'deadpool',
    'wolverine',
    'batman',
    'superman',
    'wonder-woman',
    'joker',
    'harley-quinn',
    'darth-vader',
    'yoda',
    'luke-skywalker',
    'leia',
    'mandalorian',
    'grogu',
    'woody',
    'buzz-lightyear',
    'elsa',
    'shrek',
    'spongebob',
    'pikachu',
    'goku',
    'mario',
    'harry-potter',
    'hermione',
    'jack-sparrow',
    'wednesday-addams',
    'eleven-stranger',
    'stitch',
    'black-panther',
    'groot',
  ],
};

const argv = process.argv.slice(2);
const onlyArg = argv.find((a) => a.startsWith('--only='));
const only = onlyArg
  ? new Set(
      onlyArg
        .slice('--only='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
  : null;

const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom\.com|static-cdn\.jtvnw|yt3\.ggpht|pinimg|redd\.it|deviantart|artstation|imgur\.com|giphy|tenor\.com|beatapraska|imagenmia|seaart|firefly|alamy|shutterstock|depositphotos|wixmp/i;
const BLOCK_PATH =
  /avatar|fanart|ai[-_]?generat|midjourney|stable[-_]?diffusion|cosplay|lego|funko|plush|screenshot-ui/i;

fs.mkdirSync(rawRoot, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function bake(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const vf =
    'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2';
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

function queriesFor(entry) {
  const n = entry.name;
  if (entry.bucket === 'ficcion') {
    const franchise = entry.roleEs || entry.roleEn || '';
    return [
      `"${n}" ${franchise} movie still face`,
      `"${n}" ${franchise} official still`,
      `${n} ${franchise} character close-up photo`,
      `${n} ${franchise} production still -cosplay -fanart -lego`,
    ];
  }
  if (entry.bucket === 'deporte') {
    return [
      `"${n}" foto prensa cara`,
      `${n} portrait press photo`,
      `${n} entrevista foto`,
      `${n} red carpet photo`,
    ];
  }
  if (entry.bucket === 'musica') {
    return [
      `"${n}" cantante foto prensa`,
      `${n} singer portrait photo`,
      `${n} red carpet face`,
      `${n} interview photo`,
    ];
  }
  return [
    `"${n}" foto cara`,
    `${n} portrait photo`,
    `${n} press photo face`,
    `${n} entrevista`,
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
    if (/marca|elpais|abc\.es|larazon|vogue|forbes|people|variety|billboard|rollingstone|getty|unidadeditorial|antena3|mediaset|as\.com|sport\.es|espn|disney|marvel|warner|lucasfilm|pixar|imdb|hollywoodreporter|deadline/i.test(url))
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

const bySlug = Object.fromEntries(fullManifest().map((e) => [e.slug, e]));
const jobs = [];
for (const [bucket, slugs] of Object.entries(PRIORITY)) {
  if (only && !only.has(bucket)) continue;
  for (const slug of slugs) {
    const e = bySlug[slug];
    if (!e) {
      console.warn('UNKNOWN', slug);
      continue;
    }
    const dest = path.join(portraits, e.bucket, `${slug}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) continue;
    jobs.push(e);
  }
}

console.log('jobs', jobs.length);
let ok = 0;
let fail = 0;

for (const e of jobs) {
  const dest = path.join(portraits, e.bucket, `${e.slug}.jpg`);
  const dir = path.join(rawRoot, e.slug);
  fs.mkdirSync(dir, { recursive: true });
  console.log('SEARCH', e.bucket, e.name);
  const urls = await candidatesFor(e);
  if (!urls.length) {
    console.warn('NOURLS', e.slug);
    fail += 1;
    continue;
  }
  let baked = false;
  for (let i = 0; i < Math.min(urls.length, 10); i++) {
    const { url, score } = urls[i];
    const rawPath = path.join(dir, `c${i + 1}.img`);
    try {
      await download(url, rawPath);
      if (bake(rawPath, dest)) {
        fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score }, null, 2));
        console.log('OK', e.bucket, e.slug, `s${score}`, url.slice(0, 90));
        ok += 1;
        baked = true;
        break;
      }
    } catch (err) {
      console.warn('DL', e.slug, i + 1, err.message);
    }
  }
  if (!baked) {
    console.warn('FAIL', e.slug);
    fail += 1;
  }
  await sleep(400);
}

const counts = {};
for (const b of Object.keys(PRIORITY)) {
  const p = path.join(portraits, b);
  counts[b] = fs.existsSync(p) ? fs.readdirSync(p).filter((f) => /\.jpe?g$/i.test(f)).length : 0;
}
console.log(JSON.stringify({ ok, fail, counts }, null, 2));
