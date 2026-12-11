/**
 * Spanish rap/urbano pack → Spotify portraits + 4 whoami banks.
 *
 *   node scripts/add-es-rap-pack.mjs --fetch
 *   node scripts/add-es-rap-pack.mjs --wire
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const musicaDir = path.join(root, 'frontend/public/portraits/musica');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'es-rap-pack');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Verified via Spotify oembed title. Natos/Waor publish mainly as the duo. */
export const SINGERS = [
  {
    slug: 'natos-y-waor',
    nameEs: 'Natos y Waor',
    nameEn: 'Natos y Waor',
    wiki: 'Natos_y_Waor',
    spotify: '1QJbbsxg2wqidJj51d3otw',
  },
  {
    slug: 'recycled-j',
    nameEs: 'Recycled J',
    nameEn: 'Recycled J',
    wiki: 'Recycled_J',
    spotify: '4bWHA8fMNjzfGPQqnh5D6y',
  },
  {
    slug: 'cruz-cafune',
    nameEs: 'Cruz Cafuné',
    nameEn: 'Cruz Cafuné',
    wiki: 'Cruz_Cafuné',
    spotify: '3gfS9BKXBCC6dHjRpms40z',
  },
  {
    slug: 'dellafuente',
    nameEs: 'Dellafuente',
    nameEn: 'Dellafuente',
    wiki: 'Dellafuente',
    spotify: '4bJh7sMPcVRiqe5jlnsWQV',
  },
  {
    slug: 'hard-gz',
    nameEs: 'Hard GZ',
    nameEn: 'Hard GZ',
    wiki: 'Hard_GZ',
    spotify: '79N4S7UXdjo2fAh3OHJQuB',
  },
  {
    slug: 'morad',
    nameEs: 'Morad',
    nameEn: 'Morad',
    wiki: 'Morad_(rapper)',
    spotify: '4az97MtWmBQ5Db3GfDh9j9',
  },
  {
    slug: 'beny-jr',
    nameEs: 'Beny Jr',
    nameEn: 'Beny Jr',
    wiki: 'Beny_Jr',
    spotify: '22dFwJoRBV51ue5TGnC7Dt',
  },
  {
    slug: 'jc-reyes',
    nameEs: 'JC Reyes',
    nameEn: 'JC Reyes',
    wiki: 'JC_Reyes',
    spotify: '0FwnPHExlRRxEZPLAi5tmG',
  },
  {
    slug: 'sfdk',
    nameEs: 'SFDK',
    nameEn: 'SFDK',
    wiki: 'SFDK',
    spotify: '56n1NeXsTOOxjX3Z4lVMTJ',
  },
].map((s) => ({
  ...s,
  roleEs: 'cantante',
  roleEn: 'singer',
  tags: ['people', 'music'],
}));

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);

function bake(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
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

async function spotifyArtistImage(artistId) {
  const oembed = `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/artist/${artistId}`)}`;
  const res = await fetch(oembed, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`oembed ${res.status}`);
  const data = await res.json();
  if (!data.thumbnail_url) throw new Error('no thumbnail');
  return {
    url: String(data.thumbnail_url).replace('ab67616100005174', 'ab6761610000e5eb'),
    title: data.title || '',
  };
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*,*/*;q=0.8' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error(`too small ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function fetchBatch() {
  fs.mkdirSync(musicaDir, { recursive: true });
  fs.mkdirSync(rawRoot, { recursive: true });
  const report = { ok: [], fail: [] };

  for (const entry of SINGERS) {
    const dest = path.join(musicaDir, `${entry.slug}.jpg`);
    const dir = path.join(rawRoot, entry.slug);
    fs.mkdirSync(dir, { recursive: true });
    try {
      const { url, title } = await spotifyArtistImage(entry.spotify);
      const raw = path.join(dir, 'spotify.img');
      await download(url, raw);
      if (!bake(raw, dest)) throw new Error('bake failed');
      fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, title, spotify: entry.spotify }, null, 2));
      console.log('OK', entry.slug, title, url.slice(0, 90));
      report.ok.push(entry.slug);
    } catch (e) {
      console.warn('FAIL', entry.slug, e.message);
      report.fail.push(entry.slug);
    }
  }

  fs.writeFileSync(path.join(root, 'scripts/_es-rap-pack-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log('done ok', report.ok.length, 'fail', report.fail.length);
}

function wireBanks() {
  const banks = BANK_RELS.map((rel) => ({
    rel,
    data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')),
  }));
  const existingWiki = new Set(banks[0].data.map((e) => e.wiki));
  const toAdd = [];

  for (const entry of SINGERS) {
    const image = `/portraits/musica/${entry.slug}.jpg`;
    const abs = path.join(musicaDir, `${entry.slug}.jpg`);
    if (!fs.existsSync(abs) || fs.statSync(abs).size < 8000) {
      console.warn('SKIP wire missing', entry.slug);
      continue;
    }
    if (existingWiki.has(entry.wiki)) {
      console.log('SKIP already', entry.wiki);
      continue;
    }
    toAdd.push({ entry, image });
  }

  if (!toAdd.length) {
    console.log('wire: nothing new');
    return;
  }

  for (const { rel, data } of banks) {
    const isEn = rel.includes('whoami-en');
    for (const { entry, image } of toAdd) {
      data.push({
        name: isEn ? entry.nameEn : entry.nameEs,
        wiki: entry.wiki,
        tags: entry.tags,
        image,
        role: isEn ? entry.roleEn : entry.roleEs,
      });
    }
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  }

  console.log(
    'wired',
    toAdd.length,
    toAdd.map((x) => x.entry.nameEs).join(', '),
  );
}

if (args.fetch) await fetchBatch();
if (args.wire) wireBanks();
if (!args.fetch && !args.wire) console.log('Usage: --fetch | --wire');
