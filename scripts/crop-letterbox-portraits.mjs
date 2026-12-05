/**
 * Detect and crop white/black letterbox/pillarbox bars from square portraits.
 * Writes cropped JPG in place (backup to portraits/_pre_crop/).
 *
 *   node scripts/crop-letterbox-portraits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'frontend/public/portraits');
const backup = path.join(dir, '_pre_crop');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

fs.mkdirSync(backup, { recursive: true });

function probeEdges(file) {
  const raw = path.join(dir, `_edge_${path.basename(file)}.raw`);
  const r = spawnSync(
    FF,
    ['-y', '-i', file, '-vf', 'scale=64:64,format=gray', '-frames:v', '1', '-f', 'rawvideo', raw],
    { encoding: 'utf8' },
  );
  if (r.status !== 0 || !fs.existsSync(raw)) return null;
  const b = fs.readFileSync(raw);
  try {
    fs.unlinkSync(raw);
  } catch {
    /* ignore */
  }
  if (b.length < 64 * 64) return null;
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
  // find content bounds in 64x64
  let top = 0;
  while (top < 20 && isBar(rowMean(top))) top += 1;
  let bot = h - 1;
  while (bot > 44 && isBar(rowMean(bot))) bot -= 1;
  let left = 0;
  while (left < 20 && isBar(colMean(left))) left += 1;
  let right = w - 1;
  while (right > 44 && isBar(colMean(right))) right -= 1;
  const hasBars = top > 0 || bot < h - 1 || left > 0 || right < w - 1;
  return { hasBars, top, bot, left, right, mid };
}

function cropFile(file, edges) {
  const base = path.basename(file);
  const bak = path.join(backup, base);
  if (!fs.existsSync(bak)) fs.copyFileSync(file, bak);
  // map 64-grid crop to full frame via crop relative
  const x = edges.left / 64;
  const y = edges.top / 64;
  const ww = (edges.right - edges.left + 1) / 64;
  const hh = (edges.bot - edges.top + 1) / 64;
  if (ww < 0.55 || hh < 0.55) {
    console.warn('SKIP too aggressive', base, { ww, hh });
    return false;
  }
  const tmp = path.join(dir, `_crop_${base}`);
  const vf = `crop=iw*${ww.toFixed(4)}:ih*${hh.toFixed(4)}:iw*${x.toFixed(4)}:ih*${y.toFixed(4)},scale=640:640:force_original_aspect_ratio=increase,crop=640:640`;
  const r = spawnSync(FF, ['-y', '-i', file, '-vf', vf, '-q:v', '3', '-update', '1', '-frames:v', '1', tmp], {
    encoding: 'utf8',
  });
  if (r.status !== 0 || !fs.existsSync(tmp) || fs.statSync(tmp).size < 12000) {
    console.warn('FAIL crop', base);
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
    return false;
  }
  fs.renameSync(tmp, file);
  console.log('CROPPED', base, `bars→ content ${Math.round(ww * 100)}%x${Math.round(hh * 100)}%`);
  return true;
}

const files = fs
  .readdirSync(dir)
  .filter((n) => /\.jpe?g$/i.test(n) && !n.startsWith('_'))
  .map((n) => path.join(dir, n));

const report = { cropped: [], clean: [], failed: [], at: new Date().toISOString() };
for (const file of files) {
  const edges = probeEdges(file);
  if (!edges) {
    report.failed.push({ file: path.basename(file), reason: 'probe-failed' });
    continue;
  }
  if (!edges.hasBars) {
    report.clean.push(path.basename(file));
    console.log('CLEAN', path.basename(file));
    continue;
  }
  const ok = cropFile(file, edges);
  if (ok) report.cropped.push(path.basename(file));
  else report.failed.push({ file: path.basename(file), reason: 'crop-failed-or-too-aggressive' });
}

fs.writeFileSync(
  path.join(root, 'scripts/_letterbox-crop-report.json'),
  `${JSON.stringify(report, null, 2)}\n`,
);
console.log(
  `done cropped=${report.cropped.length} clean=${report.clean.length} failed=${report.failed.length}`,
);
