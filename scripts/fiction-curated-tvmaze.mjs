/**
 * Curated production stills (mostly TVmaze) → bake to portraits/ficcion/ → --wire banks.
 * No Wikimedia. Cover-crop square, no white pad.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ficcionDir = path.join(root, 'frontend/public/portraits/ficcion');
const rawDir = path.join(root, 'frontend/public/portraits/_raw/fiction-curated');

const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const UA = 'BetweenUandMe/1.0 (Who Am I fiction portraits)';

/** @type {{ slug: string, url: string }[]} */
const CURATED = [
  // Rick and Morty
  { slug: 'beth-smith', url: 'https://static.tvmaze.com/uploads/images/original_untouched/105/262783.jpg' },
  { slug: 'jerry-smith', url: 'https://static.tvmaze.com/uploads/images/original_untouched/427/1069308.jpg' },
  // Simpsons
  { slug: 'marge-simpson', url: 'https://static.tvmaze.com/uploads/images/original_untouched/497/1243770.jpg' },
  { slug: 'lisa-simpson', url: 'https://static.tvmaze.com/uploads/images/original_untouched/497/1243772.jpg' },
  { slug: 'burns', url: 'https://static.tvmaze.com/uploads/images/original_untouched/497/1243773.jpg' },
  { slug: 'ned-flanders', url: 'https://static.tvmaze.com/uploads/images/original_untouched/497/1243778.jpg' },
  { slug: 'krusty', url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/2201.jpg' },
  { slug: 'moe', url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/2118.jpg' },
  // SpongeBob
  { slug: 'patrick-star', url: 'https://static.tvmaze.com/uploads/images/original_untouched/96/240249.jpg' },
  { slug: 'squidward', url: 'https://static.tvmaze.com/uploads/images/original_untouched/96/240250.jpg' },
  { slug: 'mr-krabs', url: 'https://static.tvmaze.com/uploads/images/original_untouched/96/240253.jpg' },
  { slug: 'sandy-cheeks', url: 'https://static.tvmaze.com/uploads/images/original_untouched/96/240252.jpg' },
  // Naruto
  { slug: 'sasuke', url: 'https://static.tvmaze.com/uploads/images/original_untouched/352/882224.jpg' },
  { slug: 'sakura', url: 'https://static.tvmaze.com/uploads/images/original_untouched/352/882221.jpg' },
  { slug: 'kakashi', url: 'https://static.tvmaze.com/uploads/images/original_untouched/352/882236.jpg' },
  // One Piece
  { slug: 'luffy', url: 'https://static.tvmaze.com/uploads/images/original_untouched/616/1542130.jpg' },
  { slug: 'zoro', url: 'https://static.tvmaze.com/uploads/images/original_untouched/616/1542132.jpg' },
  { slug: 'nami-op', url: 'https://static.tvmaze.com/uploads/images/original_untouched/616/1542131.jpg' },
  { slug: 'sanji', url: 'https://static.tvmaze.com/uploads/images/original_untouched/616/1542134.jpg' },
  // Demon Slayer
  { slug: 'tanjiro', url: 'https://static.tvmaze.com/uploads/images/original_untouched/363/908504.jpg' },
  { slug: 'nezuko', url: 'https://static.tvmaze.com/uploads/images/original_untouched/363/908506.jpg' },
  { slug: 'zenitsu', url: 'https://static.tvmaze.com/uploads/images/original_untouched/363/908507.jpg' },
  { slug: 'inosuke', url: 'https://static.tvmaze.com/uploads/images/original_untouched/363/908505.jpg' },
  // Avatar
  { slug: 'aang', url: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1275862.jpg' },
  { slug: 'katara', url: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1275863.jpg' },
  { slug: 'zuko', url: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1275865.jpg' },
  { slug: 'toph', url: 'https://static.tvmaze.com/uploads/images/original_untouched/630/1575130.jpg' },
  { slug: 'sokka', url: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1275864.jpg' },
  // Phineas and Ferb
  { slug: 'phineas', url: 'https://static.tvmaze.com/uploads/images/original_untouched/357/894526.jpg' },
  { slug: 'doofenshmirtz', url: 'https://static.tvmaze.com/uploads/images/original_untouched/462/1155323.jpg' },
  { slug: 'perry', url: 'https://static.tvmaze.com/uploads/images/original_untouched/462/1155549.jpg' },
  // Aladdin (TV series)
  { slug: 'aladdin', url: 'https://static.tvmaze.com/uploads/images/original_untouched/212/530829.jpg' },
  { slug: 'jasmine', url: 'https://static.tvmaze.com/uploads/images/original_untouched/501/1253019.jpg' },
  { slug: 'genie', url: 'https://static.tvmaze.com/uploads/images/original_untouched/212/530828.jpg' },
  // Kung Fu Panda
  { slug: 'kung-fu-panda', url: 'https://static.tvmaze.com/uploads/images/original_untouched/472/1181926.jpg' },
  // Breaking Bad
  { slug: 'walter-white', url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/2404.jpg' },
  { slug: 'jesse-pinkman', url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/2408.jpg' },
  { slug: 'saul-goodman', url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/2403.jpg' },
  // Stranger Things
  { slug: 'steve-harrington', url: 'https://static.tvmaze.com/uploads/images/original_untouched/602/1506068.jpg' },
  // Jujutsu Kaisen
  { slug: 'gojo', url: 'https://static.tvmaze.com/uploads/images/original_untouched/608/1521610.jpg' },
  { slug: 'yuji-itadori', url: 'https://static.tvmaze.com/uploads/images/original_untouched/608/1521602.jpg' },
  { slug: 'megumi', url: 'https://static.tvmaze.com/uploads/images/original_untouched/608/1521603.jpg' },
  { slug: 'nobara', url: 'https://static.tvmaze.com/uploads/images/original_untouched/608/1521615.jpg' },
  // Attack on Titan
  { slug: 'eren-yeager', url: 'https://static.tvmaze.com/uploads/images/original_untouched/527/1319656.jpg' },
  { slug: 'mikasa', url: 'https://static.tvmaze.com/uploads/images/original_untouched/527/1319658.jpg' },
  // Bleach
  { slug: 'ichigo', url: 'https://static.tvmaze.com/uploads/images/original_untouched/427/1067784.jpg' },
  // Death Note
  { slug: 'light-yagami', url: 'https://static.tvmaze.com/uploads/images/original_untouched/578/1446211.jpg' },
  { slug: 'l-death-note', url: 'https://static.tvmaze.com/uploads/images/original_untouched/535/1338641.jpg' },
  // Fullmetal Alchemist
  { slug: 'edward-elric', url: 'https://static.tvmaze.com/uploads/images/original_untouched/400/1000255.jpg' },
  { slug: 'alphonse', url: 'https://static.tvmaze.com/uploads/images/original_untouched/400/1000256.jpg' },
  // Adventure Time
  { slug: 'finn-adventure', url: 'https://static.tvmaze.com/uploads/images/original_untouched/284/710896.jpg' },
  { slug: 'jake-adventure', url: 'https://static.tvmaze.com/uploads/images/original_untouched/284/710900.jpg' },
  { slug: 'marceline', url: 'https://static.tvmaze.com/uploads/images/original_untouched/284/710899.jpg' },
  { slug: 'princess-bubblegum', url: 'https://static.tvmaze.com/uploads/images/original_untouched/284/710897.jpg' },
  // Steven Universe
  { slug: 'steven-universe', url: 'https://static.tvmaze.com/uploads/images/original_untouched/9/23567.jpg' },
  { slug: 'garnet', url: 'https://static.tvmaze.com/uploads/images/original_untouched/71/177729.jpg' },
  // Super Mario (cartoon)
  { slug: 'luigi', url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1406104.jpg' },
  { slug: 'peach', url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1406101.jpg' },
  { slug: 'bowser', url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1406106.jpg' },
  // Zelda cartoon
  { slug: 'link', url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1405321.jpg' },
  { slug: 'zelda', url: 'https://static.tvmaze.com/uploads/images/original_untouched/562/1405324.jpg' },
  // Gumball
  { slug: 'gumball', url: 'https://static.tvmaze.com/uploads/images/original_untouched/31/79077.jpg' },
  { slug: 'darwin', url: 'https://static.tvmaze.com/uploads/images/original_untouched/31/79080.jpg' },
  // Marvel film stills (IMDb / Amazon hosting — production)
  {
    slug: 'gamora',
    url: 'https://m.media-amazon.com/images/M/MV5BNmUyOGY4ZjMtNjc1MS00MDRiLTljOWItYTU0ZTZlYmQ0OWRiXkEyXkFqcGc@._V1_.jpg',
  },
  { slug: 'palpatine', url: 'https://static.tvmaze.com/uploads/images/original_untouched/68/171995.jpg' },
  // Dragon Ball Z
  { slug: 'vegeta', url: 'https://static.tvmaze.com/uploads/images/original_untouched/569/1423112.jpg' },
  { slug: 'gohan', url: 'https://static.tvmaze.com/uploads/images/original_untouched/566/1416973.jpg' },
  { slug: 'piccolo', url: 'https://static.tvmaze.com/uploads/images/original_untouched/566/1416988.jpg' },
];

const args = new Set(process.argv.slice(2));
const bySlug = Object.fromEntries(fullManifest().map((e) => [e.slug, e]));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error('too small');
  fs.writeFileSync(dest, buf);
}

function bake(src, dest) {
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

async function bakeAll() {
  fs.mkdirSync(ficcionDir, { recursive: true });
  fs.mkdirSync(rawDir, { recursive: true });
  const report = { ok: [], fail: [] };
  for (const { slug, url } of CURATED) {
    if (!bySlug[slug]) {
      report.fail.push({ slug, reason: 'no_manifest' });
      continue;
    }
    const dest = path.join(ficcionDir, `${slug}.jpg`);
    const raw = path.join(rawDir, `${slug}.img`);
    try {
      await dl(url, raw);
      if (!bake(raw, dest)) throw new Error('bake failed');
      report.ok.push(slug);
      console.log('OK', slug);
    } catch (e) {
      report.fail.push({ slug, reason: e.message, url });
      console.warn('FAIL', slug, e.message);
    }
  }
  fs.writeFileSync(
    path.join(root, 'scripts/_fiction-curated-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log('done', report.ok.length, 'ok', report.fail.length, 'fail');
}

function wireBanks() {
  const BANK_RELS = [
    'frontend/public/data/whoami-es.json',
    'frontend/public/data/whoami-en.json',
    'backend/data/whoami-es.json',
    'backend/data/whoami-en.json',
  ];
  const banks = BANK_RELS.map((rel) => ({ rel, data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) }));
  const existingImages = new Set(banks[0].data.map((e) => e.image));
  const ficOrder = fullManifest()
    .filter((x) => x.bucket === 'ficcion')
    .map((x) => x.slug);
  const toAdd = [];
  for (const slug of ficOrder) {
    const e = bySlug[slug];
    if (!e) continue;
    const image = `/portraits/ficcion/${slug}.jpg`;
    const abs = path.join(ficcionDir, `${slug}.jpg`);
    if (!fs.existsSync(abs) || fs.statSync(abs).size < 8000) continue;
    if (existingImages.has(image)) continue;
    toAdd.push({ e, image });
  }
  if (!toAdd.length) {
    console.log('wire: nothing new');
    return;
  }
  for (const { rel, data } of banks) {
    const isEn = rel.includes('whoami-en');
    for (const { e, image } of toAdd) {
      data.push({
        name: isEn ? e.nameEn || e.name : e.name,
        wiki: (isEn ? e.nameEn || e.name : e.name).replace(/\s+/g, '_'),
        tags: e.tags,
        image,
        role: isEn ? e.roleEn : e.roleEs,
      });
    }
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  }
  console.log('wired', toAdd.length, toAdd.map((x) => x.e.name).join('; '));
}

if (args.has('--wire-only')) {
  wireBanks();
} else {
  await bakeAll();
  if (args.has('--wire') || !args.has('--no-wire')) wireBanks();
}