/**
 * Download + face-crop portraits for characters missing local images.
 * Usage: node scripts/fetch-missing-portraits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (https://github.com/; missing portrait bake)';

const FFMPEG =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

/** Original / on-character sources only (no AI lookalikes). */
const JOBS = [
  {
    file: 'anna-frozen.jpg',
    names: ['Anna (Frozen)'],
    url: 'https://upload.wikimedia.org/wikipedia/en/8/8a/Anna_Frozen.png',
    face: true,
  },
  {
    file: 'ferb.jpg',
    names: ['Ferb Fletcher'],
    url: 'https://upload.wikimedia.org/wikipedia/en/b/ba/Ferb_Fletcher.png',
    face: true,
  },
  {
    file: 'hulk.jpg',
    names: ['Hulk'],
    url: 'https://upload.wikimedia.org/wikipedia/en/a/aa/Hulk_%28circa_2019%29.png',
    face: true,
  },
  {
    file: 'jack-sparrow.jpg',
    names: ['Jack Sparrow'],
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/64/Johnny_Depp_as_Captain_Jack_Sparrow_in_Queensland%2C_Australia.jpg',
    face: true,
  },
  {
    file: 'goku.jpg',
    names: ['Goku'],
    // Adult left panel of Toriyama dual
    url: 'https://upload.wikimedia.org/wikipedia/en/4/4c/GokumangaToriyama.png',
    crop: '120:360:0:20',
    face: false,
  },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function download(url, dest, attempt = 0) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'image/*,*/*' },
    redirect: 'follow',
  });
  if ((res.status === 429 || res.status === 400) && attempt < 6) {
    await sleep(3000 * (attempt + 1));
    return download(url, dest, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 32).toString('utf8').toLowerCase();
  if (head.includes('<!doctype') || head.includes('<html')) throw new Error('HTML');
  if (buf.length < 800) throw new Error('too small');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function ffmpeg(...args) {
  const r = spawnSync(FFMPEG, ['-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) || 'ffmpeg fail');
}

function toFaceJpg(src, dest) {
  // Top-biased square crop for cara/hombros
  ffmpeg(
    '-i',
    src,
    '-vf',
    "crop=min(iw\\,ih*0.95):min(iw\\,ih*0.95):'(iw-ow)/2':0,scale=640:640",
    '-update',
    '1',
    '-frames:v',
    '1',
    dest,
  );
}

function cropThenJpg(src, dest, crop) {
  const tmp = dest + '.tmp.jpg';
  ffmpeg('-i', src, '-vf', `crop=${crop},scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2:black`, '-update', '1', '-frames:v', '1', tmp);
  fs.renameSync(tmp, dest);
}

function patchBanks(file, names) {
  const image = `/portraits/${file}`;
  for (const rel of [
    'frontend/public/data/whoami-es.json',
    'frontend/public/data/whoami-en.json',
    'backend/data/whoami-es.json',
    'backend/data/whoami-en.json',
  ]) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) {
      if (names.includes(c.name)) c.image = image;
    }
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const job of JOBS) {
    const raw = path.join(outDir, `_raw_${job.file}`);
    const dest = path.join(outDir, job.file);
    try {
      console.log('---', job.file);
      const n = await download(job.url, raw);
      console.log(' downloaded', n);
      if (job.crop) cropThenJpg(raw, dest, job.crop);
      else if (job.face) toFaceJpg(raw, dest);
      else fs.copyFileSync(raw, dest);
      fs.unlinkSync(raw);
      patchBanks(job.file, job.names);
      console.log(' OK', job.file);
    } catch (e) {
      console.error(' FAIL', job.file, e.message);
      if (fs.existsSync(raw)) fs.unlinkSync(raw);
    }
    await sleep(2000);
  }

  const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
  console.log(
    'still missing',
    es.filter((c) => !c.image).map((c) => c.name),
  );
}

main();
