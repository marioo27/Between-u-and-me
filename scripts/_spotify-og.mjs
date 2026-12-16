import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const musicaDir = path.join(root, 'frontend/public/portraits/musica');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'spotify-og');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

/** Verified Spotify artist IDs */
const artists = {
  'rauw-alejandro': '1mcTU81N8SdBAhZ0MfXKYd0',
  'nicky-jam': '1SupJlEpv7ES7uFO647LrJ',
  'bad-gyal': '4F4kG9L3Oq1nVJxJ3F7qXx',
  'katy-perry': '6jJ0s89eD6GaHleKKya26X',
  'nicki-minaj': '0hCNtLu0JehylgoiP8L4Gh',
  'cardi-b': '4kYSro6naA4h99M9lQeMjJ',
  'post-malone': '246dkjvS1zLTtiykXe5h60',
  'anuel-aa': '2R21vXR83lH98kGeO99Y66',
  ozuna: '1i8SpTcr7yvPOmcqrbnVXY',
};

function bake(src, dest) {
  const tmp = `${dest}.tmp.jpg`;
  const r = spawnSync(
    FF,
    [
      '-y',
      '-i',
      src,
      '-vf',
      'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2',
      '-q:v',
      '3',
      '-update',
      '1',
      '-frames:v',
      '1',
      tmp,
    ],
    { encoding: 'utf8' },
  );
  if (r.status !== 0 || !fs.existsSync(tmp)) return false;
  fs.renameSync(tmp, dest);
  return true;
}

for (const [slug, id] of Object.entries(artists)) {
  const page = `https://open.spotify.com/artist/${id}`;
  try {
    const res = await fetch(page, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html',
      },
    });
    const html = await res.text();
    const m =
      html.match(/property="og:image"\s+content="([^"]+)"/i) ||
      html.match(/content="([^"]+)"\s+property="og:image"/i);
    if (!m) {
      console.warn('no og', slug, res.status);
      continue;
    }
    const url = m[1];
    console.log(slug, url.slice(0, 120));
    const dir = path.join(rawRoot, slug);
    fs.mkdirSync(dir, { recursive: true });
    const imgRes = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' },
    });
    if (!imgRes.ok) {
      console.warn('img fail', slug, imgRes.status);
      continue;
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const raw = path.join(dir, 'spotify.img');
    fs.writeFileSync(raw, buf);
    const dest = path.join(musicaDir, `${slug}.jpg`);
    if (bake(raw, dest)) console.log('BAKED', slug, buf.length);
    else console.warn('bake fail', slug);
  } catch (e) {
    console.warn(slug, e.message);
  }
}
