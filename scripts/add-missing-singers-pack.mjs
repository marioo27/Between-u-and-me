/**
 * Add missing stage-name singers to Who Am I (portraits + 4 banks).
 *
 *   node scripts/add-missing-singers-pack.mjs --fetch
 *   node scripts/add-missing-singers-pack.mjs --wire
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const musicaDir = path.join(root, 'frontend/public/portraits/musica');
const rawRoot = path.join(root, 'frontend/public/portraits/_raw', 'singers-pack');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Missing from live bank; good for Who Am I + real-name game. */
export const SINGERS = [
  {
    slug: 'feid',
    nameEs: 'Feid',
    nameEn: 'Feid',
    wiki: 'Feid',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Feid Ferxxo cantante foto', 'Feid Colombian singer red carpet', 'Feid Salomón Villada press photo'],
  },
  {
    slug: 'anuel-aa',
    nameEs: 'Anuel AA',
    nameEn: 'Anuel AA',
    wiki: 'Anuel_AA',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Anuel AA singer photo', 'Anuel AA red carpet face', 'Anuel AA cantante foto prensa'],
  },
  {
    slug: 'ozuna',
    nameEs: 'Ozuna',
    nameEn: 'Ozuna',
    wiki: 'Ozuna',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Ozuna singer portrait photo', 'Ozuna cantante foto prensa', 'Ozuna red carpet 2023'],
  },
  {
    slug: 'rauw-alejandro',
    nameEs: 'Rauw Alejandro',
    nameEn: 'Rauw Alejandro',
    wiki: 'Rauw_Alejandro',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Rauw Alejandro singer photo', 'Rauw Alejandro red carpet face', 'Rauw Alejandro cantante foto'],
  },
  {
    slug: 'farruko',
    nameEs: 'Farruko',
    nameEn: 'Farruko',
    wiki: 'Farruko',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Farruko singer photo', 'Farruko cantante puerto rico foto', 'Farruko red carpet'],
  },
  {
    slug: 'nicky-jam',
    nameEs: 'Nicky Jam',
    nameEn: 'Nicky Jam',
    wiki: 'Nicky_Jam',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Nicky Jam singer photo', 'Nicky Jam cantante foto prensa', 'Nicky Jam red carpet face'],
  },
  {
    slug: 'bad-gyal',
    nameEs: 'Bad Gyal',
    nameEn: 'Bad Gyal',
    wiki: 'Bad_Gyal',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Bad Gyal cantante española foto', 'Bad Gyal Alba Farelo photo', 'Bad Gyal singer portrait'],
  },
  {
    slug: 'duki',
    nameEs: 'Duki',
    nameEn: 'Duki',
    wiki: 'Duki',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Duki cantante argentino foto', 'Duki trap Argentina photo', 'Duki Mauro Lombardo press'],
  },
  {
    slug: 'la-pantera',
    nameEs: 'La Pantera',
    nameEn: 'La Pantera',
    wiki: 'La_Pantera_(singer)',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: [
      'La Pantera cantante canario foto',
      'La Pantera Sergio Aimar photo',
      'La Pantera Quevedo Cayó la noche cantante',
    ],
  },
  {
    slug: 'katy-perry',
    nameEs: 'Katy Perry',
    nameEn: 'Katy Perry',
    wiki: 'Katy_Perry',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Katy Perry singer portrait photo', 'Katy Perry red carpet face 2024', 'Katy Perry press photo'],
  },
  {
    slug: 'nicki-minaj',
    nameEs: 'Nicki Minaj',
    nameEn: 'Nicki Minaj',
    wiki: 'Nicki_Minaj',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Nicki Minaj singer portrait photo', 'Nicki Minaj red carpet face', 'Nicki Minaj press photo'],
  },
  {
    slug: 'cardi-b',
    nameEs: 'Cardi B',
    nameEn: 'Cardi B',
    wiki: 'Cardi_B',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Cardi B singer portrait photo', 'Cardi B red carpet face', 'Cardi B press photo'],
  },
  {
    slug: 'post-malone',
    nameEs: 'Post Malone',
    nameEn: 'Post Malone',
    wiki: 'Post_Malone',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Post Malone singer portrait photo', 'Post Malone red carpet face', 'Post Malone press photo'],
  },
  {
    slug: 'pink',
    nameEs: 'P!nk',
    nameEn: 'P!nk',
    wiki: 'Pink_(singer)',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['P!nk singer Pink Alecia Moore photo', 'Pink singer red carpet face', 'P!nk concert portrait photo'],
  },
  {
    slug: 'lana-del-rey',
    nameEs: 'Lana Del Rey',
    nameEn: 'Lana Del Rey',
    wiki: 'Lana_Del_Rey',
    roleEs: 'cantante',
    roleEn: 'singer',
    tags: ['people', 'music'],
    queries: ['Lana Del Rey singer portrait photo', 'Lana Del Rey red carpet face', 'Lana Del Rey press photo'],
  },
];

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);

const BLOCK_HOST =
  /wikimedia|wikipedia|wikia|fandom|pinimg|redd\.it|deviantart|artstation|imgur|giphy|tenor|alamy|shutterstock|depositphotos|wixmp|seaart|midjourney|freepik|dreamstime|tmdb\.org|istockphoto|stock\.adobe|123rf|vecteezy/i;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadBanks() {
  return BANK_RELS.map((rel) => ({ rel, data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) }));
}

function bakeOne(src, dest) {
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

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      Referer: 'https://www.bing.com/',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct && !ct.includes('image') && !ct.includes('octet-stream') && !ct.includes('webp')) {
    throw new Error(`not image: ${ct}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 12_000) throw new Error(`too small ${buf.length}`);
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function parseMurls(html) {
  const normalized = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const out = [];
  const re = /"murl"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(normalized))) out.push(m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
  return [...new Set(out)];
}

function scoreUrl(url, entry) {
  let score = 0;
  try {
    const u = new URL(url);
    if (BLOCK_HOST.test(u.hostname) || BLOCK_HOST.test(url)) return -1000;
    const tokens = `${entry.nameEs} ${entry.slug}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/[\s-]+/)
      .filter((t) => t.length > 2);
    const pathLow = decodeURIComponent(url).toLowerCase();
    for (const t of tokens) if (pathLow.includes(t)) score += 25;
    if (
      /billboard|rollingstone|variety|people\.com|getty|elpais|abc\.es|vogue|gq\.com|nme\.com|pitchfork|los40|hollywoodreporter|deadline|hollywoodweekly|espn|univision|marca|as\.com/i.test(
        url,
      )
    )
      score += 45;
    if (/\.(jpe?g)(\?|$)/i.test(url)) score += 5;
    if (/maxresdefault|hqdefault|ytimg/i.test(url)) score -= 30;
  } catch {
    return -1000;
  }
  return score;
}

async function bingMurls(query) {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(query)}&first=0&count=40&qft=+filterui:photo-photo&adlt=moderate`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`bing ${res.status}`);
  return parseMurls(await res.text());
}

async function candidatesFor(entry) {
  const seen = new Set();
  const scored = [];
  for (const q of entry.queries) {
    try {
      for (const u of await bingMurls(q)) {
        if (seen.has(u)) continue;
        seen.add(u);
        const s = scoreUrl(u, entry);
        if (s > -1000) scored.push({ url: u, score: s });
      }
    } catch (e) {
      console.warn('BINGFAIL', entry.slug, e.message);
    }
    await sleep(350);
    if (scored.length >= 45) break;
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

async function fetchBatch() {
  fs.mkdirSync(musicaDir, { recursive: true });
  fs.mkdirSync(rawRoot, { recursive: true });
  const report = { ok: [], fail: [] };

  for (const entry of SINGERS) {
    const dest = path.join(musicaDir, `${entry.slug}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) {
      console.log('SKIP exists', entry.slug);
      report.ok.push(entry.slug);
      continue;
    }
    const dir = path.join(rawRoot, entry.slug);
    fs.mkdirSync(dir, { recursive: true });
    console.log('SEARCH', entry.nameEs);
    const urls = await candidatesFor(entry);
    if (!urls.length) {
      report.fail.push({ slug: entry.slug, reason: 'no_urls' });
      continue;
    }
    let baked = false;
    for (let i = 0; i < Math.min(urls.length, 16); i += 1) {
      const { url, score } = urls[i];
      const rawPath = path.join(dir, `c${i + 1}.img`);
      try {
        await download(url, rawPath);
        if (bakeOne(rawPath, dest)) {
          fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify({ url, score }, null, 2));
          console.log('OK', entry.slug, score, url.slice(0, 110));
          report.ok.push(entry.slug);
          baked = true;
          break;
        }
      } catch (err) {
        console.warn('try', entry.slug, i + 1, err.message);
      }
    }
    if (!baked) report.fail.push({ slug: entry.slug, reason: 'no_passing_bake' });
    await sleep(400);
  }

  fs.writeFileSync(path.join(root, 'scripts/_singers-pack-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log('report ok', report.ok.length, 'fail', report.fail.length);
}

function wireBanks() {
  const banks = loadBanks();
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
      console.log('SKIP wire already', entry.wiki);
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
