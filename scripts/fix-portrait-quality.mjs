import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (portrait quality fix)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 40).toString('utf8').toLowerCase();
  if (head.includes('<html') || head.includes('<!doctype')) throw new Error('HTML');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function ff(src, dest, vf) {
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-update', '1', '-frames:v', '1', dest], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) || 'ffmpeg');
}

function squarePad(src, dest) {
  ff(
    src,
    dest,
    'scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2:white',
  );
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
  console.log('patched', file, names.join(', '));
}

function unpatch(names) {
  for (const rel of [
    'frontend/public/data/whoami-es.json',
    'frontend/public/data/whoami-en.json',
    'backend/data/whoami-es.json',
    'backend/data/whoami-en.json',
  ]) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) if (names.includes(c.name)) delete c.image;
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
  console.log('unpatched', names.join(', '));
}

async function bakeTvmaze(key, names, url, bg = 'white') {
  const raw = path.join(out, `_raw_${key}.jpg`);
  const dest = path.join(out, `${key}.jpg`);
  console.log('DL', key, url);
  await dl(url, raw);
  ff(
    raw,
    dest,
    `scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2:${bg}`,
  );
  patch(`${key}.jpg`, names);
}

async function main() {
  // Candace + refresh P&F cast from TVmaze (clean solo art)
  await bakeTvmaze(
    'candace',
    ['Candace Flynn'],
    'https://static.tvmaze.com/uploads/images/original_untouched/462/1155322.jpg',
  );
  await bakeTvmaze(
    'ferb',
    ['Ferb Fletcher'],
    'https://static.tvmaze.com/uploads/images/original_untouched/462/1155551.jpg',
  );
  await bakeTvmaze(
    'phineas-flynn',
    ['Phineas Flynn'],
    'https://static.tvmaze.com/uploads/images/original_untouched/357/894526.jpg',
  );
  await bakeTvmaze(
    'perry-the-platypus',
    ['Perry el Ornitorrinco', 'Perry the Platypus'],
    'https://static.tvmaze.com/uploads/images/original_untouched/462/1155549.jpg',
  );

  // Woody / Buzz — try better sources; if still bad, unpatch and rely on wiki
  // Disney/Pixar fair-use on wiki is posters; prefer unpatch over garbage crop
  // Search TVmaze Toy Story characters
  try {
    const show = await (
      await fetch('https://api.tvmaze.com/singlesearch/shows?q=toy+story&embed=cast', {
        headers: { 'User-Agent': UA },
      })
    ).json();
    console.log('toy story show?', show?.id, show?.name);
    for (const row of show?._embedded?.cast || []) {
      const ch = row.character;
      console.log('  ', ch.name, ch.image?.original || 'noimg');
    }
  } catch (e) {
    console.log('tvmaze toy story', e.message);
  }

  // Unpatch Woody if still the bad crop — we'll decide after inspecting Candace
  // Also unpatch other tiny/bad baked files that look worse than wiki thumbs
  // (done after visual check)

  console.log('done bake pass');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
