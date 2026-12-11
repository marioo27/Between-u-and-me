/** Dump 4 Bing candidates per missing singer for visual pick. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'singers-cands');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BLOCK =
  /wikimedia|wikipedia|wikia|fandom|pinimg|redd\.it|deviantart|artstation|imgur|giphy|tenor|alamy|shutterstock|depositphotos|wixmp|freepik|dreamstime|tmdb|istock|123rf|vecteezy|slideserve|carglass|imageneseducativas|somosmamas|diariodeburgos|impacto989/i;

const jobs = [
  { slug: 'rauw-alejandro', q: ['Rauw Alejandro cantante close up face photo', 'Rauw Alejandro Billboard portrait'] },
  { slug: 'nicky-jam', q: ['Nicky Jam singer close up face photo', 'Nicky Jam Billboard portrait 2021'] },
  { slug: 'bad-gyal', q: ['Bad Gyal Alba Farelo close up face photo', 'Bad Gyal cantante española portrait'] },
  { slug: 'katy-perry', q: ['Katy Perry singer close-up face portrait photo', 'Katy Perry red carpet face 2023'] },
  { slug: 'nicki-minaj', q: ['Nicki Minaj singer close-up face portrait', 'Nicki Minaj pink friday press photo face'] },
  { slug: 'cardi-b', q: ['Cardi B singer close-up face portrait photo', 'Cardi B red carpet face press'] },
  { slug: 'post-malone', q: ['Post Malone singer close-up face portrait', 'Post Malone tattoos face press photo'] },
  { slug: 'anuel-aa', q: ['Anuel AA singer close-up face no text', 'Anuel AA portrait press photo'] },
  { slug: 'ozuna', q: ['Ozuna singer close-up face portrait no watermark', 'Ozuna press photo face'] },
];

function parseMurls(html) {
  const n = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const out = [];
  const re = /"murl"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(n))) out.push(m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
  return [...new Set(out)];
}

async function bing(q) {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(q)}&first=0&count=40&qft=+filterui:photo-photo+filterui:face-face&adlt=moderate`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) throw new Error(`bing ${res.status}`);
  return parseMurls(await res.text());
}

function bake(src, dest) {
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
      dest,
    ],
    { encoding: 'utf8' },
  );
  return r.status === 0 && fs.existsSync(dest) && fs.statSync(dest).size > 8000;
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Accept: 'image/*,*/*;q=0.8',
      Referer: 'https://www.bing.com/',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 12000) throw new Error('small');
  fs.writeFileSync(dest, buf);
}

for (const job of jobs) {
  const dir = path.join(rawRoot, job.slug);
  fs.mkdirSync(dir, { recursive: true });
  const seen = new Set();
  const urls = [];
  for (const q of job.q) {
    try {
      for (const u of await bing(q)) {
        if (seen.has(u) || BLOCK.test(u)) continue;
        seen.add(u);
        urls.push(u);
      }
    } catch (e) {
      console.warn(job.slug, e.message);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  let n = 0;
  for (let i = 0; i < urls.length && n < 4; i += 1) {
    try {
      const raw = path.join(dir, `c${n + 1}.img`);
      const jpg = path.join(dir, `c${n + 1}.jpg`);
      await download(urls[i], raw);
      if (bake(raw, jpg)) {
        fs.writeFileSync(path.join(dir, `c${n + 1}.url.txt`), `${urls[i]}\n`);
        console.log('OK', job.slug, `c${n + 1}`, urls[i].slice(0, 90));
        n += 1;
      }
    } catch {
      /* skip */
    }
  }
  console.log(job.slug, 'saved', n);
}
