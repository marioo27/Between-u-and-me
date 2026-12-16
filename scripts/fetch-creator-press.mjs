/**
 * Fetch press/editorial face photos via Bing Images (not Twitch avatars / stock).
 * Bakes 640 cover crops into streamers / tiktokers / redes.
 *
 *   node scripts/fetch-creator-press.mjs
 *   node scripts/fetch-creator-press.mjs --only=ibai-llanos,dulceida
 *   node scripts/fetch-creator-press.mjs --force
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const rawRoot = path.join(portraits, '_raw', 'press');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const argv = process.argv.slice(2);
const force = argv.includes('--force');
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

/** Hard-block Commons, platform avatars, stock headshot farms, AI generators */
const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom\.com|static-cdn\.jtvnw|yt3\.ggpht|googleusercontent\.com\/a\/|twimg\.com\/profile|tiktokcdn|cdninstagram|fbcdn\.net|lookaside\.fbsbx|redd\.it|pinimg\.com|deviantart|artstation|imgur\.com|giphy|tenor\.com|beatapraska|cristinarobles|imagenmia|seaart\.|firefly|midjourney|thispersondoesnotexist|generated\.photos|spencphoto|postaliaestudio|insightfotografia|maribelserver|resumodolivro|sanborns|alamy|shutterstock|depositphotos|istockphoto|gettyimages\.com\/photos\/stock|wixmp\.com|lisimg\.com|wallpapers\.com|nationaltoday/i;

const BLOCK_PATH =
  /avatar|profile_images|default_profile|emote|sticker|logo|vector|clipart|cartoon|fanart|ai[-_]?generat|midjourney|stable[-_]?diffusion|headshot-generator|temp-convert|firefly|retrato-profesional|retratos-profesionales|sesion-de-fotos|fotografia-de-retratos|headshots-madrid/i;

const PREFER_HOST =
  /marca\.com|unidadeditorial|elpais\.com|elmundo\.es|abc\.es|larazon|antena3|telecinco|mediaset|revistagq|vogue\.|forbes|efe\.com|clara\.es|ondacero|europafm|flooxernow|shangay|hola\.com|vanitatis|lecturas|semana\.es|people\.com|variety\.com|billboard|rollingstone|teenvogue|elle\.|glamour|cosmopolitan|mtv\.|espn|as\.com|sport\.es|mundodeportivo|lavanguardia|20minutos|okdiario|elconfidencial|elespanol|cadenaser|cope\.es|los40|mtmad|ytimg\.com\/vi\//i;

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
  if (buf.length < 15_000) throw new Error(`too small ${buf.length}`);
  // reject tiny/placeholder-ish
  if (buf.length > 8_000_000) throw new Error(`too large ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function parseMurls(html) {
  const normalized = html
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'");
  const out = [];
  const re = /"murl"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(normalized))) {
    const url = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    out.push(url);
  }
  return [...new Set(out)];
}

function scoreUrl(url, name) {
  let score = 0;
  try {
    const u = new URL(url);
    if (BLOCK_HOST.test(u.hostname) || BLOCK_HOST.test(url) || BLOCK_PATH.test(url)) return -1000;
    if (PREFER_HOST.test(u.hostname) || PREFER_HOST.test(url)) score += 50;
    const tokens = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);
    const pathLow = decodeURIComponent(url).toLowerCase();
    for (const t of tokens) {
      if (pathLow.includes(t)) score += 25;
    }
    if (/\.(jpe?g)(\?|$)/i.test(url)) score += 5;
    if (/maxresdefault|hqdefault|sddefault/i.test(url)) score -= 15; // yt thumbs often noisy
    if (/clipping|multimedia|photos?\//i.test(url)) score += 10;
  } catch {
    return -1000;
  }
  return score;
}

async function bingMurls(query) {
  const q = encodeURIComponent(query);
  const url = `https://www.bing.com/images/async?q=${q}&first=0&count=35&qft=+filterui:photo-photo&adlt=moderate`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`bing ${res.status}`);
  return parseMurls(await res.text());
}

function queriesFor(entry) {
  const n = entry.name;
  const role =
    entry.bucket === 'streamers'
      ? 'streamer'
      : entry.bucket === 'tiktokers'
        ? 'tiktok'
        : 'youtuber influencer';
  return [
    `"${n}" ${role} foto`,
    `"${n}" entrevista`,
    `${n} ${role} cara`,
    `${n} premiere red carpet`,
    `${n} marca streamers`,
    `${n} portrait photo -stock -headshot -studio`,
  ];
}

async function candidatesFor(entry) {
  const seen = new Set();
  const scored = [];
  for (const q of queriesFor(entry)) {
    try {
      const found = await bingMurls(q);
      for (const u of found) {
        if (seen.has(u)) continue;
        seen.add(u);
        const s = scoreUrl(u, entry.name);
        if (s <= -1000) continue;
        scored.push({ url: u, score: s });
      }
    } catch (e) {
      console.warn('BINGFAIL', entry.slug, q, e.message);
    }
    await sleep(350 + Math.floor(Math.random() * 350));
    if (scored.length >= 40) break;
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

const targets = fullManifest().filter((e) => ['streamers', 'tiktokers', 'social'].includes(e.bucket));
const jobs = targets.filter((e) => !only || only.has(e.slug));

let ok = 0;
let skip = 0;
let fail = 0;

for (const e of jobs) {
  const dest = path.join(portraits, e.bucket, `${e.slug}.jpg`);
  if (!force && fs.existsSync(dest) && fs.statSync(dest).size > 8000) {
    console.log('SKIP', e.bucket, e.slug);
    skip += 1;
    continue;
  }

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
  let tried = 0;
  for (const { url, score } of urls) {
    if (tried >= 12) break;
    tried += 1;
    let ext = '.jpg';
    try {
      const p = new URL(url).pathname;
      const m = p.match(/\.(jpe?g|png|webp)$/i);
      if (m) ext = m[0].toLowerCase();
    } catch {
      /* ignore */
    }
    const rawPath = path.join(dir, `c${tried}${ext}`);
    try {
      await download(url, rawPath);
      if (bake(rawPath, dest)) {
        console.log('OK', e.bucket, e.slug, `try${tried}`, `s${score}`, url.slice(0, 95));
        ok += 1;
        baked = true;
        // keep a sidecar of chosen url for QA
        fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score, tried }, null, 2));
        break;
      }
      console.warn('BAKEFAIL', e.slug, tried);
    } catch (err) {
      console.warn('DLFAIL', e.slug, tried, err.message);
    }
    await sleep(180);
  }
  if (!baked) {
    console.warn('FAIL', e.slug, 'after', tried, 'tries');
    fail += 1;
  }
  await sleep(450);
}

console.log(JSON.stringify({ ok, skip, fail, total: jobs.length }, null, 2));
