/**
 * Purge Who Am I entries without a good local portrait.
 * Rule: no usable photo → character out of the bank (not letter fallback).
 *
 * Quality gates (ffmpeg signalstats):
 * - missing image field / missing file
 * - file < 9KB
 * - near-black (YAVG < 18)
 * - near-white (YAVG > 245)
 * - flat low-contrast small file (YDIF < 1.2 && size < 25KB)
 *
 * Usage: node scripts/purge-bad-whoami-portraits.mjs [--dry]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const dry = process.argv.includes('--dry');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const banks = {
  esFront: 'frontend/public/data/whoami-es.json',
  enFront: 'frontend/public/data/whoami-en.json',
  esBack: 'backend/data/whoami-es.json',
  enBack: 'backend/data/whoami-en.json',
};

function load(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function save(rel, data) {
  const dest = path.join(root, rel);
  const tmp = `${dest}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, dest);
}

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

function judge(entry) {
  if (!entry.image || !String(entry.image).startsWith('/portraits/')) {
    return { ok: false, reason: 'no-image-field' };
  }
  const file = entry.image.split('/').pop();
  const full = path.join(portraits, file);
  if (!fs.existsSync(full)) {
    return { ok: false, reason: 'missing-file', file };
  }
  const size = fs.statSync(full).size;
  if (size < 9000) {
    return { ok: false, reason: 'tiny', file, size };
  }
  try {
    const { mean, dif } = signalstats(full);
    if (mean != null && mean < 18) {
      return { ok: false, reason: 'near-black', file, mean, size };
    }
    if (mean != null && mean > 245) {
      return { ok: false, reason: 'near-white', file, mean, size };
    }
    if (dif != null && dif < 1.2 && size < 25000) {
      return { ok: false, reason: 'flat', file, mean, dif, size };
    }
    return { ok: true, file, mean, dif, size };
  } catch (e) {
    return { ok: false, reason: 'probe-fail', file, err: String(e.message || e) };
  }
}

const es = load(banks.esFront);
const en = load(banks.enFront);
if (es.length !== en.length) {
  console.warn('WARN length mismatch es/en', es.length, en.length);
}

const purged = [];
const kept = [];
const dropWikis = new Set();
const dropFiles = new Set();

for (let i = 0; i < es.length; i += 1) {
  const row = es[i];
  const verdict = judge(row);
  if (verdict.ok) {
    kept.push({ wiki: row.wiki, name: row.name, file: verdict.file });
    continue;
  }
  dropWikis.add(row.wiki);
  if (verdict.file) dropFiles.add(verdict.file);
  purged.push({
    wiki: row.wiki,
    name: row.name,
    enName: en[i]?.name,
    reason: verdict.reason,
    file: verdict.file,
    mean: verdict.mean,
    size: verdict.size,
  });
}

console.log(`scanned ${es.length}; keep ${kept.length}; purge ${purged.length}${dry ? ' (dry)' : ''}`);
for (const p of purged) {
  console.log('PURGE', p.reason, p.name, p.file || '', p.mean ?? '', p.size ?? '');
}

const report = {
  scannedAt: new Date().toISOString(),
  dry,
  before: es.length,
  keep: kept.length,
  purge: purged.length,
  purged,
};
fs.writeFileSync(
  path.join(root, 'scripts/_portrait-purge-report.json'),
  `${JSON.stringify(report, null, 2)}\n`,
);

if (dry) {
  console.log('dry run — banks untouched');
  process.exit(0);
}

for (const rel of Object.values(banks)) {
  const data = load(rel);
  const next = data.filter((c) => !dropWikis.has(c.wiki));
  save(rel, next);
  console.log('saved', rel, data.length, '->', next.length);
}

const badDir = path.join(portraits, '_bad');
fs.mkdirSync(badDir, { recursive: true });
let moved = 0;
for (const f of dropFiles) {
  const full = path.join(portraits, f);
  if (!fs.existsSync(full)) continue;
  const dest = path.join(badDir, f);
  if (fs.existsSync(dest)) fs.unlinkSync(dest);
  fs.renameSync(full, dest);
  moved += 1;
}
console.log('quarantined files', moved, '-> portraits/_bad/');
console.log('done. keep', kept.length, 'characters with usable portraits');
