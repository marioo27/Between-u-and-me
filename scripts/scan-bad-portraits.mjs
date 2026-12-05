/**
 * Scan baked Who Am I portraits for tiny / near-black / flat garbage.
 * Writes scripts/_bad-portraits.json and unpatches banks when --fix.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const doFix = process.argv.includes('--fix');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const banks = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

function signalstats(file) {
  const r = spawnSync(
    FF,
    ['-i', file, '-vf', 'signalstats', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const log = `${r.stderr || ''}`;
  const yavg = [...log.matchAll(/YAVG:([0-9.]+)/g)].map((m) => Number(m[1]));
  const ydif = [...log.matchAll(/YDIF:([0-9.]+)/g)].map((m) => Number(m[1]));
  const mean = yavg.length ? yavg.reduce((a, b) => a + b, 0) / yavg.length : null;
  const dif = ydif.length ? ydif.reduce((a, b) => a + b, 0) / ydif.length : null;
  return { mean, dif };
}

const es = JSON.parse(fs.readFileSync(path.join(root, banks[0]), 'utf8'));
const bad = [];
const missing = [];

for (const c of es) {
  if (!c.image) {
    missing.push({ name: c.name, issue: 'no-image-field' });
    continue;
  }
  const file = c.image.split('/').pop();
  const full = path.join(portraits, file);
  if (!fs.existsSync(full)) {
    bad.push({ f: file, name: c.name, reason: 'missing-file' });
    continue;
  }
  const size = fs.statSync(full).size;
  if (size < 9000) {
    bad.push({ f: file, name: c.name, reason: 'tiny', size });
    continue;
  }
  try {
    const { mean, dif } = signalstats(full);
    if (mean != null && mean < 18) {
      bad.push({ f: file, name: c.name, reason: 'near-black', mean, size });
    } else if (mean != null && mean > 245) {
      bad.push({ f: file, name: c.name, reason: 'near-white', mean, size });
    } else if (dif != null && dif < 1.2 && size < 25000) {
      bad.push({ f: file, name: c.name, reason: 'flat', mean, dif, size });
    }
  } catch (e) {
    bad.push({ f: file, name: c.name, reason: 'probe-fail', err: String(e.message || e) });
  }
}

const out = { bad, missing, scannedAt: new Date().toISOString() };
fs.writeFileSync(path.join(root, 'scripts/_portrait-scan.json'), JSON.stringify(out, null, 2));
console.log('bad', bad.length, 'missing', missing.length);
for (const b of bad) console.log('BAD', b.reason, b.f, b.name || '', b.mean ?? '', b.size ?? '');
for (const m of missing.slice(0, 40)) console.log('MISS', m.name);
if (missing.length > 40) console.log('... +', missing.length - 40, 'more missing');

if (doFix && bad.length) {
  const names = [...new Set(bad.map((b) => b.name).filter(Boolean))];
  const files = [...new Set(bad.map((b) => b.f).filter(Boolean))];
  for (const rel of banks) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) {
      if (names.includes(c.name)) delete c.image;
    }
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
  for (const f of files) {
    const full = path.join(portraits, f);
    if (fs.existsSync(full)) {
      fs.renameSync(full, `${full}.bad`);
      console.log('quarantine', f);
    }
  }
  console.log('unpatched', names.length, 'characters');
}
