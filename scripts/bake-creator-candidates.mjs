/**
 * Bake portraits from scripts/_creator-bing-candidates.json (or overrides).
 * Tries several URLs per slug until bake succeeds.
 *
 *   node scripts/bake-creator-candidates.mjs --slugs=illojuan,spreen
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const rawRoot = path.join(portraits, '_raw', 'press');
const candPath = path.join(root, 'scripts/_creator-bing-candidates.json');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const slugArg = process.argv.find((a) => a.startsWith('--slugs='));
const slugs = slugArg
  ? slugArg
      .slice('--slugs='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

const candidates = JSON.parse(fs.readFileSync(candPath, 'utf8'));
const bySlug = Object.fromEntries(fullManifest().map((e) => [e.slug, e]));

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
      Referer: 'https://www.bing.com/',
      Accept: 'image/*,*/*;q=0.8',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct && !ct.includes('image') && !ct.includes('octet-stream') && !ct.includes('webp')) {
    throw new Error(`not image ${ct}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 15_000) throw new Error(`small ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

const list = slugs || Object.keys(candidates);
let ok = 0;
let fail = 0;

for (const slug of list) {
  const entry = bySlug[slug];
  if (!entry) {
    console.warn('UNKNOWN', slug);
    fail += 1;
    continue;
  }
  const urls = candidates[slug] || [];
  if (!urls.length) {
    console.warn('NOCAND', slug);
    fail += 1;
    continue;
  }
  const dir = path.join(rawRoot, slug);
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(portraits, entry.bucket, `${slug}.jpg`);
  let baked = false;
  for (let i = 0; i < Math.min(urls.length, 12); i++) {
    const url = urls[i];
    const rawPath = path.join(dir, `r${i + 1}.img`);
    try {
      await download(url, rawPath);
      if (bake(rawPath, dest)) {
        fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, i: i + 1 }, null, 2));
        console.log('OK', entry.bucket, slug, `r${i + 1}`, url.slice(0, 100));
        ok += 1;
        baked = true;
        break;
      }
    } catch (e) {
      console.warn('DL', slug, i + 1, e.message);
    }
  }
  if (!baked) {
    console.warn('FAIL', slug);
    fail += 1;
  }
}

console.log(JSON.stringify({ ok, fail }, null, 2));
