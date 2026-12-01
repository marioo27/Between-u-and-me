import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMePortraitBot/1.0 (contact: local; educational game portraits)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'image/avif,image/webp,image/*,*/*;q=0.8' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 64).toString('utf8').toLowerCase();
  if (head.includes('<!doctype') || head.includes('<html')) throw new Error('got HTML');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function imageUrl(wiki, fileTitle) {
  await sleep(2500);
  const api = `https://${wiki}/w/api.php?action=query&titles=${encodeURIComponent(
    fileTitle,
  )}&prop=imageinfo&iiprop=url|mime|size&format=json`;
  const text = await (await fetch(api, { headers: { 'User-Agent': UA } })).text();
  if (text.startsWith('You are')) throw new Error('rate limited: ' + text.slice(0, 80));
  const j = JSON.parse(text);
  return Object.values(j.query.pages)[0]?.imageinfo?.[0]?.url || null;
}

function ff(src, dest, vf) {
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-update', '1', '-frames:v', '1', dest], {
    encoding: 'utf8',
  });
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
  console.log('OK', file, names.join(' / '));
}

async function bake({ key, names, wiki, fileTitle, url, vf, ext = '.jpg' }) {
  const dest = path.join(out, `${key}.jpg`);
  const raw = path.join(out, `_raw_${key}${ext}`);
  let src = url;
  if (!src) {
    src = await imageUrl(wiki, fileTitle);
    if (!src) {
      console.log('NOURL', key, fileTitle);
      return false;
    }
  }
  console.log('DL', key, src);
  await dl(src, raw);
  ff(
    raw,
    dest,
    vf ||
      "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:0,scale=640:640",
  );
  patch(`${key}.jpg`, names);
  return true;
}

async function main() {
  // Scarlet Witch — Frank Cho comic panel (solo character)
  try {
    await bake({
      key: 'scarlet-witch',
      names: ['Scarlet Witch'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Scarlet Witch.jpg',
      vf: "crop=min(iw\\,ih*1.1):min(iw\\,ih*1.1):(iw-ow)/2:0,scale=640:640",
    });
  } catch (e) {
    console.log('SW', e.message);
  }

  // Cap comic fair-use candidates
  for (const fileTitle of [
    'File:Captain America Vol 1 100.jpg',
    'File:CaptainAmerica109.jpg',
    'File:Captain America Comics 1.jpg',
    'File:Steve Rogers Captain America.jpg',
  ]) {
    try {
      const ok = await bake({
        key: 'captain-america',
        names: ['Capitán América', 'Captain America'],
        wiki: 'en.wikipedia.org',
        fileTitle,
        vf: "crop=min(iw\\,ih*0.85):min(iw\\,ih*0.85):(iw-ow)/2:ih*0.05,scale=640:640",
      });
      if (ok) break;
    } catch (e) {
      console.log('CAP', fileTitle, e.message);
    }
  }

  // Black Widow comic
  for (const fileTitle of [
    'File:Black Widow (Natasha Romanova).png',
    'File:BlackWidow.jpg',
    'File:Black Widow Vol 1 1.jpg',
    'File:Natasha Romanova.jpg',
  ]) {
    try {
      const ok = await bake({
        key: 'black-widow',
        names: ['Black Widow'],
        wiki: 'en.wikipedia.org',
        fileTitle,
        vf: "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:0,scale=640:640",
      });
      if (ok) break;
    } catch (e) {
      console.log('BW', fileTitle, e.message);
    }
  }

  // Mulan / Buzz / Woody / Voldemort / Billy Mandy
  const more = [
    {
      key: 'mulan',
      names: ['Mulan'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Mulan_(Disney_character).png',
    },
    {
      key: 'mulan',
      names: ['Mulan'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Mulan disney.png',
    },
    {
      key: 'buzz',
      names: ['Buzz Lightyear'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Buzz Lightyear.png',
    },
    {
      key: 'woody',
      names: ['Woody'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Woody_(Toy_Story).png',
    },
    {
      key: 'voldemort',
      names: ['Voldemort'],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:Lord Voldemort.jpg',
    },
    {
      key: 'billy-mandy-screen',
      names: [],
      wiki: 'en.wikipedia.org',
      fileTitle: 'File:BillyandMandyScreen.jpg',
    },
  ];

  for (const item of more) {
    try {
      await bake(item);
    } catch (e) {
      console.log(item.key, item.fileTitle, e.message);
    }
  }

  // TVmaze Billy + Mandy character galleries
  try {
    await bake({
      key: 'billy',
      names: ['Billy'],
      url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1407253.jpg',
    });
  } catch (e) {
    console.log('billy tvmaze', e.message);
  }
  await sleep(1000);
  try {
    // Mandy character page often uses similar CDN pattern — probe API
    const page = await (
      await fetch('https://api.tvmaze.com/characters/194001', { headers: { 'User-Agent': UA } })
    ).json();
    console.log('mandy api', page?.name, page?.image?.original);
    if (page?.image?.original) {
      await bake({ key: 'mandy', names: ['Mandy'], url: page.image.original });
    }
  } catch (e) {
    console.log('mandy', e.message);
  }

  // Also Billy via API in case CDN path differs
  try {
    const page = await (
      await fetch('https://api.tvmaze.com/characters/194000', { headers: { 'User-Agent': UA } })
    ).json();
    console.log('billy api', page?.name, page?.image?.original);
  } catch (e) {
    console.log('billy api', e.message);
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
