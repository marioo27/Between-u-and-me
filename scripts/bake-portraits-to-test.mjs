/**
 * Bake portraits into frontend/public/portraits/test/ without white pads.
 * Keeps originals in _audit_rescue when retouching.
 *
 *   node scripts/bake-portraits-to-test.mjs --from=frontend/public/portraits/_audit_rescue --files=a.jpg,b.jpg
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);

const fromDir = path.resolve(root, args.from || 'frontend/public/portraits/_audit_rescue');
const outDir = path.resolve(root, args.out || 'frontend/public/portraits/test');
const rescueDir = path.resolve(root, 'frontend/public/portraits/_audit_rescue');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(rescueDir, { recursive: true });

const files = args.files
  ? String(args.files)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : fs.readdirSync(fromDir).filter((n) => /\.jpe?g$/i.test(n));

function probeBars(file) {
  const raw = path.join(outDir, `_edge_${path.basename(file)}.raw`);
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
  return {
    hasBars: top > 0 || bot < h - 1 || left > 0 || right < w - 1,
    top,
    bot,
    left,
    right,
  };
}

function bake(src, destName) {
  const dest = path.join(outDir, destName);
  const rescuePath = path.join(rescueDir, destName);
  if (path.resolve(src) !== path.resolve(rescuePath)) {
    fs.copyFileSync(src, rescuePath);
  }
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
    console.warn('FAIL', destName);
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
    return false;
  }
  fs.renameSync(tmp, dest);
  console.log('OK', destName, edges.hasBars ? 'cropped-bars' : 'direct');
  return true;
}

let n = 0;
for (const f of files) {
  const src = path.isAbsolute(f) ? f : path.join(fromDir, f);
  if (!fs.existsSync(src)) {
    console.warn('missing', f);
    continue;
  }
  if (bake(src, path.basename(f).replace(/\.png$/i, '.jpg'))) n += 1;
}
console.log(`baked ${n}/${files.length} → ${outDir}`);
