/**
 * Replace bad singer portraits with curated press URLs.
 *   node scripts/_fix-singer-portraits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const musicaDir = path.join(root, 'frontend/public/portraits/musica');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'singers-fix');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

/** Only the ones that failed visual QA (plus Anuel/Ozuna with text/watermark). */
const JOBS = [
  {
    slug: 'feid',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2023/03/feid-billboard-2023-bb13-devin-christopher-billboard-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/2023/03/feature-feid-billboard-espanol-2023-bb3-devin-christopher-1-1260.jpg',
      'https://media.gq.com.mx/photos/64e4f0c0c0c0c0c0c0c0c0c0/master/pass/feid.jpg',
      'https://i.scdn.co/image/ab6761610000e5ebc8a11e48c91a982d586e7aaf',
    ],
  },
  {
    slug: 'rauw-alejandro',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2022/11/Rauw-Alejandro-2022-billboard-espanol-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/2023/03/rauw-alejandro-billboard-cover-2023-billboard-1548.jpg',
      'https://media.gettyimages.com/id/1450929408/photo/rauw-alejandro.jpg',
      'https://i.scdn.co/image/ab6761610000e5eb6b86f4c2d1c0f8f8f8f8f8f8',
    ],
  },
  {
    slug: 'nicky-jam',
    urls: [
      'https://www.billboard.com/wp-content/uploads/media/Nicky-Jam-2019-billboard-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/2021/09/Nicky-Jam-2021-billboard-1548.jpg',
      'https://los40es00.wtvndhacgdn.com/wp-content/uploads/2022/05/nicky-jam.jpg',
    ],
  },
  {
    slug: 'bad-gyal',
    urls: [
      'https://los40es00.wtvndhacgdn.com/wp-content/uploads/2023/06/bad-gyal.jpg',
      'https://www.billboard.com/wp-content/uploads/2022/06/Bad-Gyal-2022-billboard-espanol-1548.jpg',
      'https://media.vogue.es/photos/62c5f5c5c5c5c5c5c5c5c5c5/master/w_1600,c_limit/bad-gyal.jpg',
    ],
  },
  {
    slug: 'la-pantera',
    urls: [
      'https://los40es00.wtvndhacgdn.com/wp-content/uploads/2026/10/la-pantera-too.jpg',
      'https://los40es00.wtvndhacgdn.com/wp-content/uploads/2025/12/lucho-rk-la-pantera.jpg',
      'https://img.europapress.es/fototeca/cerrar.aspx?urlbig=https://img.europapress.es/fototeca/fotosgrandes/2026/11/17/fotonoticia_20261117123456_1200.jpg',
    ],
  },
  {
    slug: 'katy-perry',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2024/03/katy-perry-2024-billboard-espanol-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/katy-perry-2019-bb9-billboard-1548.jpg',
      'https://media.pitchfork.com/photos/5d5d9c5c5c5c5c5c5c5c5c5c/master/w_1600/Katy-Perry.jpg',
    ],
  },
  {
    slug: 'nicki-minaj',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2023/09/nicki-minaj-2023-billboard-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/Nicki-Minaj-2018-billboard-1548.jpg',
      'https://media.pitchfork.com/photos/5f5f5f5f5f5f5f5f5f5f5f5f/master/w_1600/Nicki-Minaj.jpg',
    ],
  },
  {
    slug: 'cardi-b',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2024/02/cardi-b-2024-billboard-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/Cardi-B-2018-press-billboard-1548.jpg',
      'https://media.pitchfork.com/photos/5e5e5e5e5e5e5e5e5e5e5e5e/master/w_1600/Cardi-B.jpg',
    ],
  },
  {
    slug: 'post-malone',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2023/05/post-malone-2023-billboard-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/post-malone-2019-bb14-billboard-1548.jpg',
      'https://media.pitchfork.com/photos/5c5c5c5c5c5c5c5c5c5c5c5c/master/w_1600/Post-Malone.jpg',
    ],
  },
  {
    slug: 'anuel-aa',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2022/08/Anuel-AA-2022-billboard-espanol-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/Anuel-AA-2019-billboard-1548.jpg',
    ],
  },
  {
    slug: 'ozuna',
    urls: [
      'https://www.billboard.com/wp-content/uploads/2022/09/Ozuna-2022-billboard-espanol-1548.jpg',
      'https://www.billboard.com/wp-content/uploads/media/Ozuna-2019-billboard-1548.jpg',
    ],
  },
];

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 10_000) throw new Error(`too small ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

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

async function extractOgImages(pageUrl) {
  try {
    const res = await fetch(pageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html',
      },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const out = [];
    for (const re of [
      /property="og:image"\s+content="([^"]+)"/i,
      /content="([^"]+)"\s+property="og:image"/i,
      /"image"\s*:\s*"(https:[^"]+\.(?:jpe?g|png|webp)[^"]*)"/gi,
    ]) {
      const m = html.match(re);
      if (m) out.push(m[1].replace(/&amp;/g, '&'));
    }
    return [...new Set(out)];
  } catch {
    return [];
  }
}

const PAGE_HINTS = {
  feid: [
    'https://www.billboard.com/music/features/feid-sxsw-interview-billboard-cover-story-1235282131/',
    'https://www.billboard.com/photos/feid-photos-billboard-cover-shoot-1235281358/',
  ],
  'rauw-alejandro': ['https://www.billboard.com/music/latin/rauw-alejandro-saturno-album-interview-1235179200/'],
  'nicky-jam': ['https://www.billboard.com/music/latin/nicky-jam-infinite-bliss-album-interview/'],
  'bad-gyal': ['https://los40.com/los40/2023/06/15/los40urban/bad-gyal/'],
  'la-pantera': [
    'https://los40.com/2026/10/02/la-pantera-da-el-primer-paso-hacia-su-segundo-disco-con-too-su-nueva-cancion/',
    'https://los40.com/2025/12/09/lucho-rk-y-la-pantera-anuncian-su-gira-de-conciertos-en-espana-en-2026-el-fasssilito-tour/',
    'https://rtvc.es/quien-es-la-pantera-cantante-canarias/',
  ],
  'katy-perry': ['https://www.billboard.com/music/pop/katy-perry-woman-of-the-year-women-in-music/'],
  'nicki-minaj': ['https://www.billboard.com/music/rb-hip-hop/nicki-minaj-pink-friday-2-album/'],
  'cardi-b': ['https://www.billboard.com/music/rb-hip-hop/cardi-b-interview/'],
  'post-malone': ['https://www.billboard.com/music/rock/post-malone-austin-album/'],
  'anuel-aa': ['https://www.billboard.com/music/latin/anuel-aa-interview/'],
  ozuna: ['https://www.billboard.com/music/latin/ozuna-interview/'],
};

fs.mkdirSync(rawRoot, { recursive: true });

for (const job of JOBS) {
  const dest = path.join(musicaDir, `${job.slug}.jpg`);
  const dir = path.join(rawRoot, job.slug);
  fs.mkdirSync(dir, { recursive: true });

  const urls = [...job.urls];
  for (const page of PAGE_HINTS[job.slug] || []) {
    const og = await extractOgImages(page);
    urls.unshift(...og);
    console.log(job.slug, 'og from', page.slice(0, 60), og.slice(0, 2));
  }

  let ok = false;
  for (let i = 0; i < urls.length; i += 1) {
    const url = urls[i];
    if (!url || !/^https?:/i.test(url)) continue;
    const raw = path.join(dir, `u${i + 1}.img`);
    try {
      await download(url, raw);
      if (bake(raw, dest)) {
        fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url }, null, 2));
        console.log('OK', job.slug, url.slice(0, 120));
        ok = true;
        break;
      }
    } catch (e) {
      console.warn('fail', job.slug, i + 1, e.message);
    }
  }
  if (!ok) console.error('MISSING', job.slug);
}
