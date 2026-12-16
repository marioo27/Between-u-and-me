/**
 * P3 — replace grave Who Am I portraits (Bing press + bake). No Wikimedia.
 *   node scripts/p3-grave-portraits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const rejectsDir = path.join(portraits, 'rejects');
const rawRoot = path.join(portraits, '_raw', 'p3');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom\.com|static-cdn\.jtvnw|yt3\.ggpht|pinimg|redd\.it|deviantart|artstation|imgur\.com|giphy|tenor\.com|beatapraska|imagenmia|seaart|firefly|alamy|shutterstock|depositphotos|wixmp/i;
const BLOCK_PATH =
  /avatar|fanart|ai[-_]?generat|midjourney|stable[-_]?diffusion|cosplay|lego|funko|plush|screenshot-ui|group|equipo|todos|lineup|wallpaper/i;

/** @type {{ slug: string, bucket: string, name: string, oldFiles?: string[], queries: string[], extraUrls?: string[] }[]} */
const JOBS = [
  {
    slug: 'mangel',
    bucket: 'streamers',
    name: 'Mangel',
    oldFiles: ['streamers/karmaland-null.jpg'],
    queries: [
      'Mangel Willyrex youtuber retrato cara',
      'Mangel Miguel Angel Roman foto streamer',
      'Mangel Tortilla Willyrex entrevista cara foto',
      'Mangel youtuber español portrait photo face',
    ],
    extraUrls: [
      'https://pbs.twimg.com/media/FsgVmVuX0AAF4OQ.jpg',
      'https://cr00.epimg.net/radio/imagenes/2020/12/17/tendencias/1608215194_037417_1608215469_noticia_normal.jpg',
      'https://images.daznservices.com/di/library/DAZN_News/fe/10/miguel-angel-roman-twitch-dazn_29gqy5tcsm7z1x47y53t5ulz4.jpeg?t=-371956422&quality=60&w=1080',
    ],
  },
  {
    slug: 'ari-gameplays',
    bucket: 'streamers',
    name: 'Ari Gameplays',
    oldFiles: ['streamers/ari_gameplays.jpg'],
    queries: [
      'Ari Gameplays streamer retrato cara foto',
      'Ari Gameplays Arianny Tenorio portrait photo',
      'Ari Gameplays Velada entrevista foto cara',
      'Ari Gameplays mexicana streamer face photo',
    ],
    extraUrls: [
      'https://noro.mx/wp-content/uploads/2023/03/ari-gameplays-una-de-las-streamer-mas-famosas-es-juarense.jpg',
      'https://www.sdpnoticias.com/resizer/WZPAN-0zBmI8knln3M0FSHwXf70=/1280x1592/filters:format(jpg):quality(90)/cloudfront-us-east-1.images.arcpublishing.com/sdpnoticias/AYRKEA4VO5GX7GNHX5SGJTBQYY.jpg',
      'https://phantom-marca-mx.unidadeditorial.es/fa92f5142c8112d8824cea1877d98d6a/resize/1980/f/jpg/mx/assets/multimedia/imagenes/2023/02/23/16771786771425.jpg',
    ],
  },
  {
    slug: 'rivers-gg',
    bucket: 'streamers',
    name: 'Rivers',
    oldFiles: ['streamers/rivers_gg.jpg'],
    queries: [
      'Rivers Samy Rivera streamer retrato cara',
      'Riversgg Twitch foto portrait',
      'Samy Rivera Rivers streamer face photo',
      'Rivers mexicana streamer entrevista foto',
    ],
    extraUrls: [
      'https://elcomercio.pe/resizer/v2/3EXP4X3YSBD2FD7JFUPNKWXTLQ.jpg?auth=883db9f7502d1650d579cc581b8706bb7f4059e05f830c2318112eb14c8f575a&width=1200&height=1367&quality=75&smart=true',
      'https://e.radio-grpp.io/large/2023/02/02/453445_1383179.jpg',
      'https://api.setupsgamers.com/images/streamers/Rivers.jpeg',
    ],
  },
  {
    slug: 'audrey-hepburn',
    bucket: 'other',
    name: 'Audrey Hepburn',
    oldFiles: ['otros/audrey-hepburn.jpg'],
    queries: [
      'Audrey Hepburn portrait photo face',
      'Audrey Hepburn press photo close-up',
      'Audrey Hepburn 1960s portrait photograph',
    ],
  },
  {
    slug: 'lionel-messi',
    bucket: 'sports',
    name: 'Lionel Messi',
    oldFiles: ['sports/lionel-messi.jpg'],
    queries: [
      'Lionel Messi portrait press photo face 2024',
      'Leo Messi entrevista foto cara',
      'Lionel Messi Argentina portrait photo shoulders',
    ],
  },
  {
    slug: 'bad-bunny',
    bucket: 'music',
    name: 'Bad Bunny',
    oldFiles: ['music/bad-bunny.jpg'],
    queries: [
      'Bad Bunny Benito portrait press photo face 2024',
      'Bad Bunny cantante foto retrato cara',
      'Bad Bunny red carpet portrait photo',
    ],
  },
];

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

function edgeBarScore(file) {
  const r = spawnSync(
    FF,
  ['-i', file, '-vf', 'scale=64:64,signalstats', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const log = r.stderr || '';
  const yavg = [...log.matchAll(/YAVG:([0-9.]+)/g)].map((m) => Number(m[1]));
  if (yavg.length < 64) return 0;
  const mid = yavg.reduce((a, b) => a + b, 0) / yavg.length;
  const rows = [];
  for (let i = 0; i < 8; i++) rows.push(yavg.slice(i * 8, i * 8 + 8).reduce((a, b) => a + b, 0) / 8);
  const botRows = [];
  for (let i = 56; i < 64; i++) botRows.push(yavg.slice(i * 8, i * 8 + 8).reduce((a, b) => a + b, 0) / 8);
  let penalty = 0;
  for (const e of [...rows, ...botRows]) {
    if (e > 242 && Math.abs(e - mid) > 30) penalty += 15;
    if (e < 18 && Math.abs(mid - e) > 30) penalty += 15;
  }
  return penalty;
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
    if (/marca|elpais|abc\.es|larazon|vogue|forbes|people|variety|billboard|rollingstone|getty|unidadeditorial|antena3|mediaset|as\.com|sport\.es|espn|sdpnoticias|20minutos|e00-|fotografias/i.test(url))
      score += 40;
    if (/\.(jpe?g)(\?|$)/i.test(url)) score += 5;
    if (/maxresdefault|hqdefault|thumbnail|thumb-|sprite|logo/i.test(url)) score -= 25;
    if (/webp/i.test(url)) score -= 5;
  } catch {
    return -1000;
  }
  return score;
}

async function urlsFor(job) {
  const seen = new Set();
  const scored = [];
  for (const u of job.extraUrls || []) {
    if (seen.has(u)) continue;
    seen.add(u);
    const s = scoreUrl(u, job.name) + 50;
    if (s > -1000) scored.push({ url: u, score: s });
  }
  for (const q of job.queries) {
    try {
      for (const u of await bingMurls(q)) {
        if (seen.has(u)) continue;
        seen.add(u);
        const s = scoreUrl(u, job.name);
        if (s > -1000) scored.push({ url: u, score: s });
      }
    } catch (e) {
      console.warn('BINGFAIL', job.slug, e.message);
    }
    await sleep(350);
    if (scored.length >= 40) break;
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

function stashOld(relPaths) {
  fs.mkdirSync(rejectsDir, { recursive: true });
  for (const rel of relPaths) {
    const abs = path.join(portraits, rel);
    if (!fs.existsSync(abs)) continue;
    const base = path.basename(rel);
    const dest = path.join(rejectsDir, `p3-${base}`);
    try {
      fs.renameSync(abs, dest);
      console.log('MALAS', rel);
    } catch {
      fs.copyFileSync(abs, dest);
      fs.unlinkSync(abs);
    }
  }
}

const results = [];

for (const job of JOBS) {
  const dest = path.join(portraits, job.bucket, `${job.slug}.jpg`);
  stashOld(job.oldFiles || [`${job.bucket}/${job.slug}.jpg`]);
  const dir = path.join(rawRoot, job.slug);
  fs.mkdirSync(dir, { recursive: true });
  console.log('SEARCH', job.bucket, job.name);
  const urls = await urlsFor(job);
  if (!urls.length) {
    results.push({ slug: job.slug, ok: false, reason: 'no-urls' });
    continue;
  }
  let best = null;
  let baked = false;
  for (let i = 0; i < Math.min(urls.length, 14); i++) {
    const { url, score } = urls[i];
    const rawPath = path.join(dir, `c${i + 1}.img`);
    try {
      await download(url, rawPath);
      const tmpDest = `${dest}.try.jpg`;
      if (!bake(rawPath, tmpDest)) continue;
      const barPen = edgeBarScore(tmpDest);
      const sz = fs.statSync(tmpDest).size;
      console.log('TRY', job.slug, `s${score}`, `bar${barPen}`, url.slice(0, 85));
      if (barPen > 45) {
        fs.unlinkSync(tmpDest);
        continue;
      }
      fs.renameSync(tmpDest, dest);
      fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score, barPen, size: sz }, null, 2));
      results.push({ slug: job.slug, ok: true, url, score, barPen });
      baked = true;
      best = url;
      break;
    } catch (err) {
      console.warn('DL', job.slug, i + 1, err.message);
    }
  }
  if (!baked) {
    results.push({ slug: job.slug, ok: false, reason: 'no-passing-bake', tried: urls.length });
    console.warn('FAIL', job.slug);
  } else {
    console.log('OK', job.slug, best?.slice(0, 100));
  }
  await sleep(400);
}

// Delete malas stash for successful slugs
for (const r of results) {
  if (!r.ok) continue;
  const job = JOBS.find((j) => j.slug === r.slug);
  for (const rel of job?.oldFiles || []) {
    const p = path.join(rejectsDir, `p3-${path.basename(rel)}`);
    try {
      fs.unlinkSync(p);
    } catch {
      /* keep if still there */
    }
  }
}

console.log(JSON.stringify({ results }, null, 2));