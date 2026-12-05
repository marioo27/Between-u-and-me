/**
 * Download Twitch/YouTube-style avatar URLs and bake into bucket folders.
 * Usage: node scripts/fetch-creator-avatars.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const raw = path.join(portraits, '_raw', 'creators');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

fs.mkdirSync(raw, { recursive: true });

const twitch = JSON.parse(fs.readFileSync(path.join(root, 'scripts/_twitch_avatars.json'), 'utf8'));

/** slug -> { bucket, url } — extended with YouTube channel avatar URLs where known */
const extra = {
  // will merge after youtube scrape file if present
};

const ytPath = path.join(root, 'scripts/_youtube_avatars.json');
if (fs.existsSync(ytPath)) Object.assign(extra, JSON.parse(fs.readFileSync(ytPath, 'utf8')));

const bucketOf = {
  // streamers
  'ibai-llanos': 'streamers',
  'el-rubius': 'streamers',
  auronplay: 'streamers',
  thegrefg: 'streamers',
  illojuan: 'streamers',
  elxokas: 'streamers',
  vegetta777: 'streamers',
  willyrex: 'streamers',
  spreen: 'streamers',
  roier: 'streamers',
  quackity: 'streamers',
  'karmaland-null': 'streamers',
  luzugames: 'streamers',
  outconsumer: 'streamers',
  biyin: 'streamers',
  cristinini: 'streamers',
  mayichi: 'streamers',
  perxitaa: 'streamers',
  reventason: 'streamers',
  karchez: 'streamers',
  folagor: 'streamers',
  alexelcapo: 'streamers',
  sarios: 'streamers',
  ngc1991: 'streamers',
  knekro: 'streamers',
  werlyb: 'streamers',
  erene: 'streamers',
  nissaxy: 'streamers',
  rivers_gg: 'streamers',
  ari_gameplays: 'streamers',
  westcol: 'streamers',
  juansguarnizo: 'streamers',
};

function bake(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const vf =
    'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2';
  const tmp = `${dest}.tmp.jpg`;
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-q:v', '3', '-update', '1', '-frames:v', '1', tmp], {
    encoding: 'utf8',
  });
  if (r.status !== 0 || !fs.existsSync(tmp) || fs.statSync(tmp).size < 5000) {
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
    headers: { 'User-Agent': 'Mozilla/5.0 BetweenUandMe/1.0' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf.length;
}

const jobs = [];
for (const [slug, url] of Object.entries(twitch)) {
  const bucket = bucketOf[slug] || 'streamers';
  jobs.push({ slug, url, bucket });
}
for (const [slug, meta] of Object.entries(extra)) {
  jobs.push({ slug, url: meta.url || meta, bucket: meta.bucket || bucketOf[slug] || 'tiktokers' });
}

let ok = 0;
let fail = 0;
for (const j of jobs) {
  const rawPath = path.join(raw, `${j.slug}.img`);
  const dest = path.join(portraits, j.bucket, `${j.slug}.jpg`);
  try {
    const n = await download(j.url, rawPath);
    if (n < 2000) throw new Error('too small');
    if (bake(rawPath, dest)) {
      console.log('OK', j.bucket, j.slug);
      ok += 1;
    } else {
      console.warn('BAKEFAIL', j.slug);
      fail += 1;
    }
  } catch (e) {
    console.warn('FAIL', j.slug, e.message);
    fail += 1;
  }
}
console.log(`done ok=${ok} fail=${fail}`);
