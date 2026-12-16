/**
 * Urbano ES/AR + missing stage-name singers → portraits (Spotify OG) + 4 banks.
 *
 *   node scripts/add-urbano-singers-pack.mjs --fetch
 *   node scripts/add-urbano-singers-pack.mjs --wire
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const musicaDir = path.join(root, 'frontend/public/portraits/musica');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'urbano-pack');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Spotify artist ID → bank entry. IDs verified via open.spotify.com. */
export const SINGERS = [
  // ES
  {
    slug: 'rels-b',
    nameEs: 'Rels B',
    nameEn: 'Rels B',
    wiki: 'Rels_B',
    spotify: '2IMZYfNi21MGqxopj9fWx8',
  },
  {
    slug: 'lucho-rk',
    nameEs: 'Lucho RK',
    nameEn: 'Lucho RK',
    wiki: 'Lucho_RK',
    spotify: '1y6tVxTqgNfqxTayfohSKJ',
  },
  {
    slug: 'saiko',
    nameEs: 'Saiko',
    nameEn: 'Saiko',
    wiki: 'Saiko_(singer)',
    spotify: '2O8vbr4RYPpk6MRA4fio7u',
  },
  {
    slug: 'la-pantera',
    nameEs: 'La Pantera',
    nameEn: 'La Pantera',
    wiki: 'La_Pantera_(singer)',
    spotify: '0IEzMvarfVycBJAXjjEZOL',
  },
  {
    slug: 'bad-gyal',
    nameEs: 'Bad Gyal',
    nameEn: 'Bad Gyal',
    wiki: 'Bad_Gyal',
    spotify: '4F4pp8NUW08JuXwnoxglpN',
  },
  // AR
  {
    slug: 'ysy-a',
    nameEs: 'YSY A',
    nameEn: 'YSY A',
    wiki: 'YSY_A',
    spotify: '2asAYtj7NNRWw0aeEA1DSy',
  },
  {
    slug: 'neo-pistea',
    nameEs: 'Neo Pistea',
    nameEn: 'Neo Pistea',
    wiki: 'Neo_Pistea',
    spotify: '01m2XZ7m7rAz6KY3scTdaV',
  },
  {
    slug: 'duki',
    nameEs: 'Duki',
    nameEn: 'Duki',
    wiki: 'Duki',
    spotify: '1bAftSH8umNcGZ0uyV7LMg',
  },
  {
    slug: 'trueno',
    nameEs: 'Trueno',
    nameEn: 'Trueno',
    wiki: 'Trueno_(rapper)',
    spotify: '2x7PC78TmgqpEIjaGAZ0Oz',
  },
  {
    slug: 'nicki-nicole',
    nameEs: 'Nicki Nicole',
    nameEn: 'Nicki Nicole',
    wiki: 'Nicki_Nicole',
    spotify: '2UZIAOlrnyZmyzt1nuXr9y',
  },
  // LatAm / intl still missing
  {
    slug: 'feid',
    nameEs: 'Feid',
    nameEn: 'Feid',
    wiki: 'Feid',
    spotify: '2LRoIwlKmHjgvigdNGBHNo',
  },
  {
    slug: 'anuel-aa',
    nameEs: 'Anuel AA',
    nameEn: 'Anuel AA',
    wiki: 'Anuel_AA',
    spotify: '2R21vXR83lH98kGeO99Y66',
  },
  {
    slug: 'ozuna',
    nameEs: 'Ozuna',
    nameEn: 'Ozuna',
    wiki: 'Ozuna',
    spotify: '1i8SpTcr7yvPOmcqrbnVXY',
  },
  {
    slug: 'rauw-alejandro',
    nameEs: 'Rauw Alejandro',
    nameEn: 'Rauw Alejandro',
    wiki: 'Rauw_Alejandro',
    spotify: '1mcTU81TzQhprhouKaTkpq',
  },
  {
    slug: 'farruko',
    nameEs: 'Farruko',
    nameEn: 'Farruko',
    wiki: 'Farruko',
    spotify: '329e4yvIujISKGKz1BZZbO',
  },
  {
    slug: 'nicky-jam',
    nameEs: 'Nicky Jam',
    nameEn: 'Nicky Jam',
    wiki: 'Nicky_Jam',
    spotify: '1SupJlEpv7RS2tPNRaHViT',
  },
  {
    slug: 'katy-perry',
    nameEs: 'Katy Perry',
    nameEn: 'Katy Perry',
    wiki: 'Katy_Perry',
    spotify: '6jJ0s89eD6GaHleKKya26X',
  },
  {
    slug: 'nicki-minaj',
    nameEs: 'Nicki Minaj',
    nameEn: 'Nicki Minaj',
    wiki: 'Nicki_Minaj',
    spotify: '0hCNtLu0JehylgoiP8L4Gh',
  },
  {
    slug: 'cardi-b',
    nameEs: 'Cardi B',
    nameEn: 'Cardi B',
    wiki: 'Cardi_B',
    spotify: '4kYSro6naA4h99UJvo89HB',
  },
  {
    slug: 'post-malone',
    nameEs: 'Post Malone',
    nameEn: 'Post Malone',
    wiki: 'Post_Malone',
    spotify: '246dkjvS1zLTtiykXe5h60',
  },
  {
    slug: 'pink',
    nameEs: 'P!nk',
    nameEn: 'P!nk',
    wiki: 'Pink_(singer)',
    spotify: '1KCSPY1glIKqW2TotWuXOR',
  },
  {
    slug: 'lana-del-rey',
    nameEs: 'Lana Del Rey',
    nameEn: 'Lana Del Rey',
    wiki: 'Lana_Del_Rey',
    spotify: '00FQb4jTyendYWaN8pK0wa',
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
  if (!data.thumbnail_url) throw new Error('no thumbnail_url');
  // Prefer larger artist image variant when available.
  return String(data.thumbnail_url).replace('ab67616100005174', 'ab6761610000e5eb');
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Accept: 'image/*,*/*;q=0.8',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8_000) throw new Error(`too small ${buf.length}`);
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
      const url = await spotifyArtistImage(entry.spotify);
      const raw = path.join(dir, 'spotify.img');
      await download(url, raw);
      if (!bake(raw, dest)) throw new Error('bake failed');
      fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, spotify: entry.spotify }, null, 2));
      console.log('OK', entry.slug, url.slice(0, 100));
      report.ok.push(entry.slug);
    } catch (e) {
      console.warn('FAIL', entry.slug, e.message);
      report.fail.push(entry.slug);
    }
  }
  fs.writeFileSync(path.join(root, 'scripts/_urbano-pack-report.json'), `${JSON.stringify(report, null, 2)}\n`);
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
