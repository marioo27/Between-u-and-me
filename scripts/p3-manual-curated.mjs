/**
 * Curated press URLs — identity-checked. No Commons.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const CURATED = [
  {
    dest: 'streamers/mangel.jpg',
    urls: [
      'https://img.blogs.es/vizzagency/wp-content/uploads/2022/09/edit-26-819x1024.jpg',
      'https://los40es00.epimg.net/los40/imagenes/2018/03/26/videojuegos/1522066841_592127_1522066967_noticia_normal.jpg',
      'https://cr00.epimg.net/radio/imagenes/2020/12/17/tendencias/1608215194_037417_1608215469_noticia_normal.jpg',
    ],
  },
  {
    dest: 'deporte/lionel-messi.jpg',
    urls: [
      'https://media.diariouno.com.ar/p/ccb2068e69ad51c71009d9b6d3bac2b3/adjuntos/298/imagenes/009/652/0009652882/1200x0/smart/lionel-messi-camiseta-argentina.jpg',
      'https://elintransigente.com/wp-content/uploads/2022/11/Messi-Argentina-1.jpg',
      'https://ahora.com.ar/wp-content/uploads/2024/10/lionel-messi-seleccion-argentina-copa-america-2024-1832247.jpg',
    ],
  },
  {
    dest: 'musica/bad-bunny.jpg',
    urls: [
      'https://imagenes.20minutos.es/files/image_1920_1080/uploads/imagenes/2023/03/09/bad-bunny.jpeg',
      'https://www.homosensual.com/wp-content/uploads/2022/09/bad-bunny-retrato.jpg',
      'https://album.mediaset.es/eimg/2025/12/03/el-cantante-bad-bunny-lidera-la-lista-de-spotify-16-9-aspect-ratio-default-0_da39.jpg',
      'https://okdiario.com/img/2021/12/02/bad-bunny.jpg',
    ],
  },
  {
    dest: 'otros/audrey-hepburn.jpg',
    urls: [
      'https://images.fineartamerica.com/images/artworkimages/mediumlarge/2/portrait-of-audrey-hepburn-hulton-archive.jpg',
      'https://hips.hearstapps.com/hmg-prod/images/portrait-of-belgian-born-american-actress-audrey-hepburn-as-news-photo-1586363865.jpg?crop=1xw:1xh;center,top&resize=1200:*',
      'https://images.fineartamerica.com/images/artworkimages/mediumlarge/2/3-portrait-of-audrey-hepburn-hulton-archive.jpg',
    ],
  },
  {
    dest: 'streamers/ari-gameplays.jpg',
    urls: [
      'https://www.sdpnoticias.com/resizer/WZPAN-0zBmI8knln3M0FSHwXf70=/1280x1592/filters:format(jpg):quality(90)/cloudfront-us-east-1.images.arcpublishing.com/sdpnoticias/AYRKEA4VO5GX7GNHX5SGJTBQYY.jpg',
      'https://phantom-marca-mx.unidadeditorial.es/fa92f5142c8112d8824cea1877d98d6a/resize/1200/f/jpg/mx/assets/multimedia/imagenes/2023/02/23/16771786771425.jpg',
      'https://viapais.com.ar/resizer/v2/EWW6EYAHOJAYXKZ5BAGC4PR2QA.jpg',
    ],
  },
  {
    dest: 'streamers/rivers-gg.jpg',
    urls: [
      'https://media.ambito.com/p/f97eeabe16cbf7c6b514014b09396deb/adjuntos/360/imagenes/041/956/0041956852/730x0/smart/riversjpg.jpg',
      'https://cdn.milenio.com/uploads/media/2026/07/22/samy-rivers-famosa-streamer-twitch.jpg',
      'https://www.sdpnoticias.com/resizer/v2/7GED4MHQRRDD3GSBGQFWEL4PKM.jpg?smart=true&auth=e210f00c35b66263e88244dbfe0e58b19cccca12c527defab5a556d176797121&width=828&height=552',
    ],
  },
];

const rawDir = path.join(portraits, '_raw', 'p3-curated');

function probeBars(file) {
  const raw = path.join(rawDir, `_edge_${path.basename(file)}.raw`);
  const r = spawnSync(
    FF,
    ['-y', '-i', file, '-vf', 'scale=64:64,format=gray', '-frames:v', '1', '-f', 'rawvideo', raw],
    { encoding: 'utf8' },
  );
  if (r.status !== 0 || !fs.existsSync(raw)) return { hasBars: false };
  const b = fs.readFileSync(raw);
  try {
    fs.unlinkSync(raw);
  } catch {
    /* ignore */
  }
  const w = 64;
  const h = 64;
  const rowMean = (y) => {
    let s = 0;
    for (let x = 0; x < w; x += 1) s += b[y * w + x];
    return s / w;
  };
  const colMean = (x) => {
    let s = 0;
    for (let y = 0; y < h; y += 1) s += b[y * w + x];
    return s / h;
  };
  let mid = 0;
  let n = 0;
  for (let y = 16; y < 48; y += 1) {
    for (let x = 16; x < 48; x += 1) {
      mid += b[y * w + x];
      n += 1;
    }
  }
  mid /= n;
  const isBar = (edge) =>
    (edge > 235 && Math.abs(edge - mid) > 25) || (edge < 22 && Math.abs(mid - edge) > 25);
  let top = 0;
  while (top < 18 && isBar(rowMean(top))) top += 1;
  let bot = h - 1;
  while (bot > 46 && isBar(rowMean(bot))) bot -= 1;
  let left = 0;
  while (left < 18 && isBar(colMean(left))) left += 1;
  let right = w - 1;
  while (right > 46 && isBar(colMean(right))) right -= 1;
  return {
    hasBars: top > 0 || bot < h - 1 || left > 0 || right < w - 1,
    top,
    bot,
    left,
    right,
  };
}

function bake(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const edges = probeBars(src);
  let vf =
    'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2';
  if (edges.hasBars) {
    const ww = (edges.right - edges.left + 1) / 64;
    const hh = (edges.bot - edges.top + 1) / 64;
    const x = edges.left / 64;
    const y = edges.top / 64;
    if (ww >= 0.55 && hh >= 0.55) {
      vf = `crop=iw*${ww.toFixed(4)}:ih*${hh.toFixed(4)}:iw*${x.toFixed(4)}:ih*${y.toFixed(4)},scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-640)/2:(ih-640)/2`;
    }
  }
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
      Accept: 'image/*,*/*;q=0.8',
      Referer: 'https://www.bing.com/',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 10_000) throw new Error(`small ${buf.length}`);
  fs.writeFileSync(dest, buf);
}

fs.mkdirSync(rawDir, { recursive: true });
const results = [];

for (const job of CURATED) {
  const dest = path.join(portraits, job.dest);
  const slug = path.basename(job.dest, '.jpg');
  let ok = false;
  for (let i = 0; i < job.urls.length; i++) {
    const url = job.urls[i];
    const rawPath = path.join(rawDir, `${slug}-${i}.img`);
    try {
      await download(url, rawPath);
      if (bake(rawPath, dest)) {
        console.log('OK', job.dest, url.slice(0, 100));
        results.push({ dest: job.dest, ok: true, url });
        ok = true;
        break;
      }
    } catch (e) {
      console.warn('FAIL', job.dest, i, e.message);
    }
  }
  if (!ok) {
    console.warn('NOOK', job.dest);
    results.push({ dest: job.dest, ok: false });
  }
}

console.log(JSON.stringify(results, null, 2));