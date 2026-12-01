import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (portrait bake; local)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.subarray(0, 40).toString().toLowerCase().includes('<!doctype') || buf.subarray(0, 20).toString().includes('<html')) {
    throw new Error(`HTML instead of image: ${url}`);
  }
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function imageInfo(wiki, fileTitle) {
  const api = `https://${wiki}/w/api.php?action=query&titles=${encodeURIComponent(fileTitle)}&prop=imageinfo&iiprop=url|mime|size&format=json`;
  const j = await (await fetch(api, { headers: { 'User-Agent': UA } })).json();
  const page = Object.values(j.query.pages)[0];
  return page.imageinfo?.[0] || null;
}

function ff(args) {
  const r = spawnSync(FF, ['-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-500) || 'ffmpeg fail');
}

function square(src, dest, vf) {
  ff(['-i', src, '-vf', vf, '-update', '1', '-frames:v', '1', dest]);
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

async function tryBake({ key, names, wiki, fileTitle, vf, url }) {
  const dest = path.join(out, `${key}.jpg`);
  const raw = path.join(out, `_raw_${key}`);
  let srcUrl = url;
  if (!srcUrl) {
    const info = await imageInfo(wiki, fileTitle);
    if (!info?.url) {
      console.log('NO URL', key, fileTitle);
      return false;
    }
    srcUrl = info.url;
    console.log(key, info.mime, info.size, srcUrl);
  } else {
    console.log(key, 'direct', srcUrl);
  }
  const ext = path.extname(new URL(srcUrl).pathname) || '.jpg';
  const rawPath = raw + (ext.includes('.') ? ext : '.jpg');
  await dl(srcUrl, rawPath);
  square(
    rawPath,
    dest,
    vf ||
      "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:0,scale=640:640",
  );
  patch(`${key}.jpg`, names);
  return true;
}

async function main() {
  fs.mkdirSync(out, { recursive: true });

  // Fix Naruto: young left figure with MORE width so face isn't cut
  {
    const raw = path.join(out, '_raw_naruto.png');
    if (!fs.existsSync(raw)) {
      await dl('https://upload.wikimedia.org/wikipedia/en/9/9a/NarutoUzumaki.png', raw);
    }
    // Try teen on right (often fuller face) and young left
    square(raw, path.join(out, '_naruto_left.jpg'), 'crop=120:170:2:145,scale=640:640');
    square(raw, path.join(out, '_naruto_right.jpg'), 'crop=130:180:160:130,scale=640:640');
    square(raw, path.join(out, '_naruto_adult.jpg'), 'crop=140:150:80:10,scale=640:640');
    console.log('wrote naruto crop candidates');
  }

  // Cap in costume (Commons)
  await tryBake({
    key: 'captain-america',
    names: ['Capitán América', 'Captain America'],
    wiki: 'commons.wikimedia.org',
    fileTitle: 'File:Chris Evans as Steve Rogers aka Captain America (34407349161).jpg',
    vf: "crop=min(iw\\,ih*0.85):min(iw\\,ih*0.85):(iw-ow)/2:ih*0.08,scale=640:640",
  });
  await sleep(1500);

  // Black Widow — Johansson in character looks preferred if available; else press still
  for (const fileTitle of [
    'File:Scarlett Johansson by Gage Skidmore 2 (cropped).jpg',
    'File:Scarlett Johansson by Gage Skidmore 2.jpg',
    'File:Scarlett Johansson SDCC 2019.jpg',
  ]) {
    try {
      const ok = await tryBake({
        key: 'black-widow',
        names: ['Black Widow'],
        wiki: 'commons.wikimedia.org',
        fileTitle,
        vf: "crop=min(iw\\,ih*0.9):min(iw\\,ih*0.9):(iw-ow)/2:ih*0.05,scale=640:640",
      });
      if (ok) break;
    } catch (e) {
      console.log('bw fail', fileTitle, e.message);
    }
    await sleep(800);
  }

  // Scarlet Witch / Elizabeth Olsen
  for (const fileTitle of [
    'File:Elizabeth Olsen by Gage Skidmore.jpg',
    'File:Elizabeth Olsen (48468225447).jpg',
  ]) {
    try {
      const ok = await tryBake({
        key: 'scarlet-witch',
        names: ['Scarlet Witch'],
        wiki: 'commons.wikimedia.org',
        fileTitle,
        vf: "crop=min(iw\\,ih*0.9):min(iw\\,ih*0.9):(iw-ow)/2:ih*0.05,scale=640:640",
      });
      if (ok) break;
    } catch (e) {
      console.log('sw fail', fileTitle, e.message);
    }
    await sleep(800);
  }

  // Probe disney / harry potter / billy mandy fair-use names
  const probes = [
    'File:Mulan_(1998_film)_poster.jpg',
    'File:Mulan disney.jpg',
    'File:Fa Mulan.jpg',
    'File:Buzz_Lightyear.png',
    'File:Buzz Lightyear.jpg',
    'File:Woody_(Toy_Story).png',
    'File:Sheriff Woody.png',
    'File:Toy_Story.jpg',
    'File:Lord_Voldemort.jpg',
    'File:Voldemort_(Ralph_Fiennes).jpg',
    'File:Ralph Fiennes as Voldemort.jpg',
    'File:BillyandMandyScreen.jpg',
    'File:Billy and Mandy.jpg',
    'File:Candace_Flynn.png',
  ];
  for (const fileTitle of probes) {
    for (const wiki of ['en.wikipedia.org', 'commons.wikimedia.org']) {
      const info = await imageInfo(wiki, fileTitle);
      if (info?.url) console.log('FOUND', wiki, fileTitle, info.url);
      await sleep(250);
    }
  }

  // TVmaze Billy (official-ish promo still of character)
  try {
    await tryBake({
      key: 'billy',
      names: ['Billy'],
      url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1407253.jpg',
      vf: "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:0,scale=640:640",
    });
  } catch (e) {
    console.log('billy fail', e.message);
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
