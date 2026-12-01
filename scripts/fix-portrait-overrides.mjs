/**
 * Curated solo portrait overrides + wiki title fixes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (portrait override bake)';
const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

const WIKI_FIX = {
  Sonic: 'Sonic_the_Hedgehog_(character)',
  Magneto: 'Magneto_(Marvel_Comics)',
  Kirby: 'Kirby_(character)',
};

const JOBS = [
  {
    file: 'magneto.jpg',
    names: ['Magneto'],
    url: 'https://upload.wikimedia.org/wikipedia/en/e/e9/Magneto_%28Marvel_Comics_character%29.jpg',
  },
  {
    file: 'kirby.jpg',
    names: ['Kirby'],
    url: 'https://upload.wikimedia.org/wikipedia/en/4/4e/Kirby_Nintendo.png',
  },
  {
    file: 'sonic.jpg',
    names: ['Sonic'],
    // dual classic/modern art — still solo character sheet; better than species SVG
    url: 'https://upload.wikimedia.org/wikipedia/en/f/f4/Sonic_modern_and_classic_designs.png',
  },
  {
    file: 'mater.jpg',
    names: ['Mate', 'Mater'],
    url: 'https://upload.wikimedia.org/wikipedia/commons/3/3e/Mater_Cars_2_Sonoma_2011.jpg',
  },
  {
    // Fandom solo promo-style art (not the wiki collage)
    file: 'harley-quinn.jpg',
    names: ['Harley Quinn'],
    url: 'https://static.wikia.nocookie.net/marvel_dc/images/6/6e/Harley_Quinn_0002.jpg/revision/latest/scale-to-width-down/800',
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 40).toString('utf8').toLowerCase();
  if (head.includes('<html') || head.includes('<!doctype')) throw new Error('HTML');
  if (buf.length < 2000) throw new Error('too small');
  fs.writeFileSync(dest, buf);
}

function ff(src, dest) {
  const r = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      src,
      '-vf',
      'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-ow)/2:0',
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
  if (r.status !== 0) throw new Error(r.stderr?.slice(-300) || 'ffmpeg');
}

function patchImage(file, names) {
  const image = `/portraits/${file}`;
  for (const rel of BANK_RELS) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) if (names.includes(c.name)) c.image = image;
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
  console.log('patched', file, names.join(', '));
}

function patchWiki() {
  for (const rel of BANK_RELS) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) {
      if (WIKI_FIX[c.name]) c.wiki = WIKI_FIX[c.name];
    }
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
  console.log('wiki fixes', Object.keys(WIKI_FIX).join(', '));
}

async function main() {
  patchWiki();
  for (const job of JOBS) {
    const raw = path.join(out, `_raw_${job.file}`);
    const dest = path.join(out, job.file);
    try {
      console.log('DL', job.file);
      await dl(job.url, raw);
      ff(raw, dest);
      patchImage(job.file, job.names);
      fs.unlinkSync(raw);
      await sleep(1500);
    } catch (e) {
      console.warn('FAIL', job.file, e.message);
      try {
        if (fs.existsSync(raw)) fs.unlinkSync(raw);
      } catch {
        /* ignore */
      }
      await sleep(2000);
    }
  }
}

main();
