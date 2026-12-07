/**
 * P7: harvest fiction portraits from TVmaze cast APIs + curated stills.
 * Bakes square cover-crops, appends ES/EN front+back banks, appends manifest extras JSON.
 *
 *   node scripts/p7-harvest-fiction-tvmaze.mjs [--limit=120] [--dry]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ficcionDir = path.join(root, 'frontend/public/portraits/ficcion');
const rawDir = path.join(root, 'frontend/public/portraits/_raw/p7-tvmaze');
const extrasPath = path.join(root, 'scripts/_p7-fiction-extras.json');

const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const UA = 'BetweenUandMe/1.0 (Who Am I P7 fiction harvest; local bank expand)';

const BANK_RELS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];

/** Popular shows with recognizable cast portraits on TVmaze */
const SHOWS = [
  82, // Game of Thrones
  431, // Friends
  526, // The Office (US)
  169, // Breaking Bad
  2993, // Stranger Things
  83, // The Simpsons
  216, // Rick and Morty
  179, // The Big Bang Theory
  335, // Sherlock
  527, // The Walking Dead
  27436, // Wednesday
  41007, // Squid Game
  1371, // Westworld
  73, // The Vampire Diaries
  49, // Grey's Anatomy
  171, // How I Met Your Mother
  175, // The Flash (CW)
  1859, // Lucifer
  318, // Community
  321, // Parks and Recreation
  66, // Archer
  4, // Arrow
  11, // Gotham
  2907, // Dark
  46562, // House of the Dragon
  555, // Doctor Who
  76, // Teen Wolf
  2790, // Castlevania
  17861, // The Mandalorian
  42726, // The Boys
  26002, // Sex Education
  43028, // Invincible
  4103, // BoJack Horseman
  15299, // The Good Place
  549, // Peaky Blinders
  32989, // The Witcher
  37915, // Loki
  41055, // WandaVision
  1373, // Daredevil
  12036, // Jessica Jones
  1850, // Agents of SHIELD
];

/** Extra curated stills (non-Bing) for gaps / movies */
const CURATED_EXTRA = [
  {
    slug: 'catwoman',
    nameEs: 'Catwoman',
    nameEn: 'Catwoman',
    roleEs: 'DC Comics',
    roleEn: 'DC Comics',
    tags: ['ficcion', 'comics'],
    // keep existing file if present; otherwise skip download
    url: null,
  },
  {
    slug: 'ron-weasley',
    nameEs: 'Ron Weasley',
    nameEn: 'Ron Weasley',
    roleEs: 'Harry Potter',
    roleEn: 'Harry Potter',
    tags: ['ficcion', 'movies'],
    url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/93.jpg',
  },
  {
    slug: 'dumbledore',
    nameEs: 'Dumbledore',
    nameEn: 'Dumbledore',
    roleEs: 'Harry Potter',
    roleEn: 'Harry Potter',
    tags: ['ficcion', 'movies'],
    url: 'https://static.tvmaze.com/uploads/images/original_untouched/0/94.jpg',
  },
  {
    slug: 'hermione-extra-skip',
    skip: true,
  },
];

function slugify(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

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

function bankSlugs() {
  const bank = JSON.parse(fs.readFileSync(path.join(root, BANK_RELS[0]), 'utf8'));
  return new Set(
    bank.map((e) => (e.image || '').split('/').pop()?.replace(/\.jpg$/i, '')).filter(Boolean),
  );
}

function nameTaken(esName, enName) {
  const bank = JSON.parse(fs.readFileSync(path.join(root, BANK_RELS[0]), 'utf8'));
  const bankEn = JSON.parse(fs.readFileSync(path.join(root, BANK_RELS[1]), 'utf8'));
  const es = new Set(bank.map((e) => e.name.toLowerCase()));
  const en = new Set(bankEn.map((e) => e.name.toLowerCase()));
  return es.has(esName.toLowerCase()) || en.has(enName.toLowerCase());
}

async function harvestShow(showId, existing, collected) {
  const cast = await fetchJson(`https://api.tvmaze.com/shows/${showId}/cast`);
  const show = await fetchJson(`https://api.tvmaze.com/shows/${showId}`);
  const showName = show?.name || `Show ${showId}`;
  for (const row of cast) {
    const char = row?.character;
    const img =
      char?.image?.original ||
      char?.image?.medium ||
      row?.person?.image?.original ||
      row?.person?.image?.medium;
    if (!char?.name || !img) continue;
    if (/wikimedia|commons\.wikimedia/i.test(img)) continue;
    let slug = slugify(char.name);
    if (!slug || slug.length < 2) continue;
    if (existing.has(slug) || collected.has(slug)) continue;
    // avoid generic extras
    if (/^uncredited|extra|party guest|waitress|doctor$/i.test(char.name.trim())) continue;
    collected.set(slug, {
      slug,
      nameEs: char.name,
      nameEn: char.name,
      roleEs: showName,
      roleEn: showName,
      tags: ['ficcion', 'series'],
      url: img,
      showId,
    });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const limit = limitArg ? Number(limitArg.split('=')[1]) : 120;

  fs.mkdirSync(ficcionDir, { recursive: true });
  fs.mkdirSync(rawDir, { recursive: true });

  const inBank = bankSlugs();
  const onDisk = new Set(
    fs.readdirSync(ficcionDir).filter((x) => x.endsWith('.jpg')).map((f) => f.replace(/\.jpg$/i, '')),
  );

  const collected = new Map();
  const uniqueShows = [...new Set(SHOWS)];
  for (const id of uniqueShows) {
    try {
      await harvestShow(id, inBank, collected);
      console.log('show', id, 'pool', collected.size);
      await sleep(350);
    } catch (e) {
      console.warn('show fail', id, e.message);
      await sleep(500);
    }
    if (collected.size >= limit + 40) break;
  }

  // curated extras: wire existing files or download
  for (const c of CURATED_EXTRA) {
    if (c.skip) continue;
    if (inBank.has(c.slug) || collected.has(c.slug)) continue;
    const dest = path.join(ficcionDir, `${c.slug}.jpg`);
    if (c.url || fs.existsSync(dest)) collected.set(c.slug, c);
  }

  // any fiction jpg on disk not in bank → wire with slug as name fallback
  for (const slug of onDisk) {
    if (inBank.has(slug) || collected.has(slug)) continue;
    const fromManifest = fullManifest().find((e) => e.slug === slug);
    collected.set(slug, {
      slug,
      nameEs: fromManifest?.name || slug.replace(/-/g, ' '),
      nameEn: fromManifest?.nameEn || fromManifest?.name || slug.replace(/-/g, ' '),
      roleEs: fromManifest?.roleEs || 'Ficción',
      roleEn: fromManifest?.roleEn || 'Fiction',
      tags: fromManifest?.tags || ['ficcion'],
      url: null,
    });
  }

  const candidates = [...collected.values()].slice(0, limit);
  console.log('candidates', candidates.length);

  const added = [];
  const failed = [];

  for (const c of candidates) {
    if (nameTaken(c.nameEs, c.nameEn) && !fs.existsSync(path.join(ficcionDir, `${c.slug}.jpg`))) {
      // name collision with different slug — skip
      failed.push({ slug: c.slug, reason: 'name_taken' });
      continue;
    }
    const dest = path.join(ficcionDir, `${c.slug}.jpg`);
    try {
      if (!fs.existsSync(dest) || fs.statSync(dest).size < 8000) {
        if (!c.url) {
          failed.push({ slug: c.slug, reason: 'no_url' });
          continue;
        }
        if (dry) {
          added.push(c);
          continue;
        }
        const raw = path.join(rawDir, `${c.slug}.img`);
        await dl(c.url, raw);
        if (!bake(raw, dest)) throw new Error('bake failed');
        await sleep(120);
      }
      if (!dry && (!fs.existsSync(dest) || fs.statSync(dest).size < 8000)) {
        throw new Error('missing bake');
      }
      added.push(c);
      console.log('OK', c.slug);
    } catch (e) {
      failed.push({ slug: c.slug, reason: e.message });
      console.warn('FAIL', c.slug, e.message);
    }
  }

  if (dry) {
    console.log('dry run would add', added.length);
    return;
  }

  // wire banks
  const banks = BANK_RELS.map((rel) => ({
    rel,
    data: JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')),
  }));
  const existingImages = new Set(banks[0].data.map((e) => e.image));
  const toWire = added.filter((c) => {
    const image = `/portraits/ficcion/${c.slug}.jpg`;
    return !existingImages.has(image) && fs.existsSync(path.join(ficcionDir, `${c.slug}.jpg`));
  });

  for (const { rel, data } of banks) {
    const isEn = rel.includes('whoami-en');
    for (const c of toWire) {
      const image = `/portraits/ficcion/${c.slug}.jpg`;
      const name = isEn ? c.nameEn : c.nameEs;
      data.push({
        name,
        wiki: name.replace(/\s+/g, '_'),
        tags: Array.from(new Set([...(c.tags || []), 'ficcion'])),
        image,
        role: isEn ? c.roleEn : c.roleEs,
      });
    }
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  }

  const extras = toWire.map((c) => ({
    slug: c.slug,
    bucket: 'ficcion',
    name: c.nameEs,
    nameEn: c.nameEn,
    tags: Array.from(new Set([...(c.tags || []), 'ficcion'])),
    roleEs: c.roleEs,
    roleEn: c.roleEn,
  }));
  fs.writeFileSync(extrasPath, `${JSON.stringify(extras, null, 2)}\n`);

  const report = {
    wired: toWire.length,
    failed: failed.length,
    bankTotal: banks[0].data.length + toWire.length, // already written
    slugs: toWire.map((c) => c.slug),
  };
  // recount after write
  report.bankTotal = JSON.parse(fs.readFileSync(path.join(root, BANK_RELS[0]), 'utf8')).length;
  fs.writeFileSync(path.join(root, 'scripts/_p7-harvest-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log('wired', toWire.length, 'bank', report.bankTotal, 'fail', failed.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
