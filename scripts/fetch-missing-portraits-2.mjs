import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (portrait fix)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.subarray(0, 20).toString().toLowerCase().includes('<html')) throw new Error('HTML');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function ff(args) {
  const r = spawnSync(FF, ['-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) || 'ffmpeg fail');
}

function patch(file, names) {
  const image = `/portraits/${file}`;
  for (const rel of [
    'frontend/public/data/whoami-es.json',
    'frontend/public/data/whoami-en.json',
    'backend/data/whoami-es.json',
    'backend/data/whoami-en.json',
  ]) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) if (names.includes(c.name)) c.image = image;
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
}

async function main() {
  // Ferb: full tall art padded (no aggressive face crop)
  let raw = path.join(out, '_raw_ferb.png');
  console.log('ferb', await dl('https://upload.wikimedia.org/wikipedia/en/b/ba/Ferb_Fletcher.png', raw));
  ff([
    '-i',
    raw,
    '-vf',
    'scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2:black',
    '-update',
    '1',
    '-frames:v',
    '1',
    path.join(out, 'ferb.jpg'),
  ]);
  patch('ferb.jpg', ['Ferb Fletcher']);
  fs.unlinkSync(raw);
  await sleep(2000);

  // Goku adult upper body
  raw = path.join(out, '_raw_goku.png');
  console.log('goku', await dl('https://upload.wikimedia.org/wikipedia/en/4/4c/GokumangaToriyama.png', raw));
  ff([
    '-i',
    raw,
    '-vf',
    'crop=120:360:0:20,crop=120:170:0:0,scale=640:640',
    '-update',
    '1',
    '-frames:v',
    '1',
    path.join(out, 'goku.jpg'),
  ]);
  patch('goku.jpg', ['Goku']);
  fs.unlinkSync(raw);
  await sleep(2000);

  // Loki comic solo
  raw = path.join(out, '_raw_loki.png');
  console.log(
    'loki',
    await dl('https://upload.wikimedia.org/wikipedia/en/0/0a/Loki_Amazing_Spider-Man_795.png', raw),
  );
  ff([
    '-i',
    raw,
    '-vf',
    "crop=min(iw\\,ih*0.95):min(iw\\,ih*0.95):'(iw-ow)/2':0,scale=640:640",
    '-update',
    '1',
    '-frames:v',
    '1',
    path.join(out, 'loki.jpg'),
  ]);
  patch('loki.jpg', ['Loki']);
  fs.unlinkSync(raw);
  await sleep(2000);

  // Naruto young (left of anniversary art)
  raw = path.join(out, '_raw_naruto.png');
  console.log('naruto', await dl('https://upload.wikimedia.org/wikipedia/en/9/9a/NarutoUzumaki.png', raw));
  ff([
    '-i',
    raw,
    '-vf',
    'crop=95:240:5:55,scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2:black',
    '-update',
    '1',
    '-frames:v',
    '1',
    path.join(out, 'naruto.jpg'),
  ]);
  patch('naruto.jpg', ['Naruto']);
  fs.unlinkSync(raw);
  await sleep(2000);

  // Save P&F cast for Candace crop inspection
  raw = path.join(out, '_raw_pnf.jpg');
  console.log(
    'pnf',
    await dl('https://upload.wikimedia.org/wikipedia/en/8/85/Phineas_and_Ferb_characters.jpg', raw),
  );

  const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
  console.log(
    'still missing',
    es.filter((c) => !c.image).map((c) => c.name),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
