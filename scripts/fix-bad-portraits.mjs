import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMePortraitBot/1.0 (fix pass)';
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 40).toString('utf8').toLowerCase();
  if (head.includes('<html') || head.includes('<!doctype')) throw new Error('HTML');
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function imageUrl(wiki, fileTitle) {
  await sleep(3500);
  const api = `https://${wiki}/w/api.php?action=query&titles=${encodeURIComponent(
    fileTitle,
  )}&prop=imageinfo&iiprop=url|mime|size&format=json`;
  const text = await (await fetch(api, { headers: { 'User-Agent': UA } })).text();
  if (text.startsWith('You are')) throw new Error('rate-limited');
  return Object.values(JSON.parse(text).query.pages)[0]?.imageinfo?.[0]?.url || null;
}

function ff(src, dest, vf) {
  const r = spawnSync(FF, ['-y', '-i', src, '-vf', vf, '-update', '1', '-frames:v', '1', dest], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) || 'ffmpeg');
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

async function main() {
  // Cap: Comics #1 (Cap punching Hitler) — recognizable solo hero focus
  {
    const url = await imageUrl(
      'en.wikipedia.org',
      'File:Captain America Comics-1 (March 1941 Timely Comics).jpg',
    );
    if (!url) throw new Error('no cap comics 1');
    const raw = path.join(out, '_raw_cap1.jpg');
    console.log('cap', url);
    await dl(url, raw);
    // Cap is upper-center punching; crop upper body
    ff(raw, path.join(out, 'captain-america.jpg'), 'crop=280:320:120:40,scale=640:640');
    patch('captain-america.jpg', ['Capitán América', 'Captain America']);
  }

  // Black Widow: crop her from Tales of Suspense #52 cover (left mid)
  {
    const raw = path.join(out, '_raw_black-widow.jpg');
    if (!fs.existsSync(raw)) {
      const url = await imageUrl('en.wikipedia.org', 'File:Tales of Suspense 52.jpg');
      await dl(url, raw);
    }
    // Probe a few crops — write candidates
    ff(raw, path.join(out, '_bw_a.jpg'), 'crop=120:160:40:180,scale=640:640');
    ff(raw, path.join(out, '_bw_b.jpg'), 'crop=140:180:30:160,scale=640:640');
    ff(raw, path.join(out, '_bw_c.jpg'), 'crop=110:150:55:190,scale=640:640');
    console.log('wrote BW crop candidates');
  }

  // Buzz: crop Buzz from Toy Story poster (upper-right flyer)
  {
    const raw = path.join(out, '_raw_buzz.jpg');
    if (!fs.existsSync(raw)) {
      // already downloaded as buzz source maybe overwritten — re-dl poster
      const url = await imageUrl('en.wikipedia.org', 'File:Toy Story.jpg');
      await dl(url, raw);
    }
    // Get dims via ffprobe in shell later; try relative crops
    ff(raw, path.join(out, '_buzz_a.jpg'), 'crop=iw*0.45:ih*0.55:iw*0.42:ih*0.08,scale=640:640');
    ff(raw, path.join(out, '_buzz_b.jpg'), 'crop=iw*0.4:ih*0.5:iw*0.48:ih*0.05,scale=640:640');
    console.log('wrote Buzz crop candidates');
  }

  // Woody: inspect Toy Story 2 poster crops
  {
    const raw = path.join(out, '_raw_woody.jpg');
    if (!fs.existsSync(raw)) {
      const url = await imageUrl('en.wikipedia.org', 'File:Toy Story 2.jpg');
      await dl(url, raw);
    }
    ff(raw, path.join(out, '_woody_a.jpg'), 'crop=iw*0.4:ih*0.5:iw*0.05:ih*0.15,scale=640:640');
    ff(raw, path.join(out, '_woody_b.jpg'), 'crop=iw*0.35:ih*0.45:iw*0.3:ih*0.2,scale=640:640');
    console.log('wrote Woody crop candidates');
  }

  // Jack Sparrow: Johnny Depp in costume (filming, not cosplay/wax)
  {
    const url = await imageUrl(
      'commons.wikimedia.org',
      'File:Johnny Depp as Captain Jack Sparrow in Queensland, Australia.jpg',
    );
    if (url) {
      const raw = path.join(out, '_raw_jack.jpg');
      await dl(url, raw);
      ff(
        raw,
        path.join(out, 'jack-sparrow.jpg'),
        "crop=min(iw\\,ih*0.85):min(iw\\,ih*0.85):(iw-ow)/2:ih*0.05,scale=640:640",
      );
      patch('jack-sparrow.jpg', ['Jack Sparrow']);
    } else {
      console.log('no Depp Jack Sparrow crop; trying full Queensland shot');
      const url2 = await imageUrl(
        'commons.wikimedia.org',
        'File:Johnny Depp in Queensland, Australia (June 2015).JPG',
      );
      if (!url2) throw new Error('no jack');
      const raw = path.join(out, '_raw_jack.jpg');
      await dl(url2, raw);
      ff(raw, path.join(out, 'jack-sparrow.jpg'), 'crop=ih*0.55:ih*0.7:iw*0.35:ih*0.05,scale=640:640');
      patch('jack-sparrow.jpg', ['Jack Sparrow']);
    }
  }

  // Inspect Voldemort — if statue/mural, unpatch
  console.log('voldemort exists', fs.existsSync(path.join(out, 'voldemort.jpg')));

  const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
  console.log(
    'MISSING now:',
    es.filter((c) => !c.image).map((c) => c.name),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
