import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMePortraitBot/1.0 (educational; slow)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 40).toString('utf8').toLowerCase();
  if (head.includes('<!doctype') || head.includes('<html')) throw new Error('HTML');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function imageUrl(wiki, fileTitle) {
  await sleep(4000);
  const api = `https://${wiki}/w/api.php?action=query&titles=${encodeURIComponent(
    fileTitle,
  )}&prop=imageinfo&iiprop=url|mime|size&format=json`;
  const text = await (await fetch(api, { headers: { 'User-Agent': UA } })).text();
  if (text.startsWith('You are')) throw new Error('rate-limited');
  const j = JSON.parse(text);
  return Object.values(j.query.pages)[0]?.imageinfo?.[0]?.url || null;
}

function ff(src, dest, vf) {
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-update', '1', '-frames:v', '1', dest], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-300) || 'ffmpeg');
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

async function bake({ key, names, wiki, fileTitle, url, vf, ext = '.jpg' }) {
  let src = url;
  if (!src) {
    src = await imageUrl(wiki, fileTitle);
    if (!src) {
      console.log('NOURL', fileTitle);
      return false;
    }
  }
  const raw = path.join(out, `_raw_${key}${ext}`);
  console.log('DL', key, src);
  await dl(src, raw);
  ff(
    raw,
    path.join(out, `${key}.jpg`),
    vf || "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:0,scale=640:640",
  );
  patch(`${key}.jpg`, names);
  return true;
}

async function main() {
  // Mandy — confirmed TVmaze character art
  await bake({
    key: 'mandy',
    names: ['Mandy'],
    url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1407251.jpg',
  });

  // Cap covers (solo-ish)
  for (const fileTitle of [
    'File:CaptainAmerica103.jpg',
    'File:Captain America (1968) 100.jpg',
    'File:CaptainAmericaVol5Iss14.png',
    'File:Captain America Comics-1 (March 1941 Timely Comics).jpg',
  ]) {
    try {
      const ok = await bake({
        key: 'captain-america',
        names: ['Capitán América', 'Captain America'],
        wiki: 'en.wikipedia.org',
        fileTitle,
        vf: "crop=min(iw\\,ih*0.75):min(iw\\,ih*0.75):(iw-ow)/2:ih*0.08,scale=640:640",
      });
      if (ok) break;
    } catch (e) {
      console.log('cap', fileTitle, e.message);
    }
  }

  // Black Widow — avoid Commons BlackWidow.jpg (spider). Try comic covers/pages.
  for (const fileTitle of [
    'File:Black Widow Vol. 1 1.jpg',
    'File:BlackWidowVol1.jpg',
    'File:Tales of Suspense 52.jpg',
    'File:Black Widow Natasha.jpg',
  ]) {
    try {
      const ok = await bake({
        key: 'black-widow',
        names: ['Black Widow'],
        wiki: 'en.wikipedia.org',
        fileTitle,
      });
      if (ok) break;
    } catch (e) {
      console.log('bw', fileTitle, e.message);
    }
  }

  // Buzz / Woody / Voldemort after long pause
  await sleep(8000);
  for (const item of [
    {
      key: 'buzz',
      names: ['Buzz Lightyear'],
      fileTitle: 'File:Toy Story.jpg',
      wiki: 'en.wikipedia.org',
    },
    {
      key: 'woody',
      names: ['Woody'],
      fileTitle: 'File:Toy Story 2.jpg',
      wiki: 'en.wikipedia.org',
    },
    {
      key: 'voldemort',
      names: ['Voldemort'],
      fileTitle: 'File:Lord Voldemort.jpg',
      wiki: 'commons.wikimedia.org',
    },
    {
      key: 'voldemort',
      names: ['Voldemort'],
      fileTitle: 'File:First design of Voldemort\'s face (2025).jpg',
      wiki: 'commons.wikimedia.org',
    },
  ]) {
    try {
      await bake(item);
    } catch (e) {
      console.log(item.key, item.fileTitle, e.message);
    }
  }

  const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
  console.log(
    'STILL MISSING:',
    es.filter((c) => !c.image).map((c) => c.name),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
