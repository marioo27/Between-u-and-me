/**
 * Bake Who Am I portraits from Wikimedia Commons (no Google).
 *
 * Simple rules:
 * 1) Wikidata P18, else Commons search by name
 * 2) Reject junk filenames (logo, balloon, cosplay…)
 * 3) Prefer files whose name/metadata includes a recent year (2020+)
 * 4) Download → ffmpeg square → size/black quality check → keep or try next
 * 5) No usable photo → drop character from bank
 *
 *   node scripts/rebuild-whoami-portraits-commons.mjs
 *   node scripts/rebuild-whoami-portraits-commons.mjs --pilot
 *   node scripts/rebuild-whoami-portraits-commons.mjs --only=Lionel_Messi
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'frontend/public/portraits');
const UA = 'BetweenUandMe/1.0 (party-game; commons portraits; local-dev)';
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const NOW = new Date().getFullYear();
const MIN_YEAR = NOW - 6; // actualidad ≈ últimos 6 años

const JUNK =
  /\b(logo|wordmark|logotype|typography|balloon|figurine|statue|cosplay|bento|parade|float|cake|plush|lego|merchandise)\b/i;

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)=(.+)$/.exec(a);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  }),
);
const PILOT = !!args.pilot;
const ONLY = args.only
  ? new Set(String(args.only).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 60);
}

function saveJson(rel, data) {
  const dest = path.join(root, rel);
  const tmp = `${dest}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, dest);
}

async function fetchJson(url, attempt = 0) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: ctrl.signal,
    });
    if ((res.status === 429 || res.status === 503) && attempt < 5) {
      clearTimeout(t);
      await sleep(2000 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function yearIn(text) {
  const ys = [...String(text || '').matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
  const ok = ys.filter((y) => y >= 2000 && y <= NOW + 1);
  return ok.length ? Math.max(...ok) : null;
}

async function wikiQid(title) {
  const key = title.replace(/_/g, ' ');
  for (const lang of ['en', 'es']) {
    const data = await fetchJson(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(key)}`,
    );
    const qid = Object.values(data?.query?.pages ?? {})[0]?.pageprops?.wikibase_item;
    if (qid) return qid;
    await sleep(200);
  }
  return null;
}

async function p18(qid) {
  const data = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&ids=${encodeURIComponent(qid)}`,
  );
  const val = data?.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (!val || typeof val !== 'string') return null;
  return val.startsWith('File:') ? val : `File:${val}`;
}

async function fileInfo(fileTitle) {
  const title = fileTitle.startsWith('File:') ? fileTitle : `File:${fileTitle}`;
  if (JUNK.test(title)) return null;
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000`,
  );
  const info = Object.values(data?.query?.pages ?? {})[0]?.imageinfo?.[0];
  if (!info) return null;
  const mime = String(info.mime || '');
  if (!mime.startsWith('image/') || mime.includes('svg')) return null;
  const url = info.thumburl || info.url;
  if (!url) return null;

  const meta = info.extmetadata || {};
  const metaYear =
    yearIn(meta.DateTimeOriginal?.value) ||
    yearIn(meta.DateTime?.value) ||
    yearIn(meta.DateTimeDigitized?.value) ||
    yearIn(meta.ImageDate?.value) ||
    yearIn(meta.date?.value);
  const fileYear = yearIn(title);
  const year = metaYear || fileYear;

  return { title, url, year, size: info.size };
}

function searchQuery(wiki, nameEn) {
  // Use wiki disambiguator when present: Rosalía_(singer) → "Rosalía singer"
  const fromWiki = wiki.replace(/_/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  return fromWiki.length > nameEn.length ? fromWiki : nameEn;
}

function titleLooksWrong(wiki, title) {
  // Avoid classic mixups (singer vs poet).
  if (/singer/i.test(wiki) && /de\s*Castro/i.test(title)) return true;
  return false;
}

async function searchCommons(wiki, nameEn) {
  const qBase = searchQuery(wiki, nameEn);
  const queries = [
    `${qBase} ${NOW} filetype:bitmap`,
    `${qBase} ${NOW - 1} filetype:bitmap`,
    `${qBase} filetype:bitmap`,
  ];
  const seen = new Set();
  const titles = [];
  for (const q of queries) {
    const data = await fetchJson(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(q)}`,
    );
    await sleep(300);
    for (const hit of data?.query?.search ?? []) {
      if (seen.has(hit.title) || JUNK.test(hit.title)) continue;
      if (titleLooksWrong(wiki, hit.title)) continue;
      seen.add(hit.title);
      titles.push(hit.title);
    }
  }
  return titles;
}

async function candidatesFor(wiki, nameEn) {
  const out = [];
  const qid = await wikiQid(wiki);
  await sleep(200);
  if (qid) {
    const f = await p18(qid);
    await sleep(200);
    if (f && !titleLooksWrong(wiki, f)) {
      const info = await fileInfo(f);
      await sleep(200);
      if (info) out.push({ ...info, source: 'p18' });
    }
  }
  for (const title of await searchCommons(wiki, nameEn)) {
    const info = await fileInfo(title);
    await sleep(200);
    if (!info) continue;
    out.push({ ...info, source: 'search' });
  }
  // P18 first (right person), then search.
  const p18s = out.filter((c) => c.source === 'p18');
  const rest = out.filter((c) => c.source !== 'p18');
  return [...p18s, ...rest];
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'image/*' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2500) throw new Error('tiny-raw');
  fs.writeFileSync(dest, buf);
}

function bake(src, dest) {
  const r = spawnSync(
    FF,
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
  if (r.status !== 0) throw new Error('ffmpeg');
}

function okImage(file) {
  if (!fs.existsSync(file) || fs.statSync(file).size < 9000) return false;
  const r = spawnSync(FF, ['-i', file, '-vf', 'signalstats', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  const log = r.stderr || '';
  const yavg = [...log.matchAll(/YAVG:([0-9.]+)/g)].map((m) => Number(m[1]));
  if (!yavg.length) return true;
  const mean = yavg.reduce((a, b) => a + b, 0) / yavg.length;
  return mean >= 18 && mean <= 245;
}

function loadPeople() {
  if (PILOT) {
    return JSON.parse(
      fs.readFileSync(path.join(root, 'scripts/whoami-pilot-candidates.json'), 'utf8'),
    );
  }
  const es = JSON.parse(
    fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'),
  );
  const en = JSON.parse(
    fs.readFileSync(path.join(root, 'frontend/public/data/whoami-en.json'), 'utf8'),
  );
  return es.map((row, i) => ({
    nameEs: row.name,
    nameEn: en[i]?.name || row.name,
    wiki: row.wiki,
    tags: row.tags || [],
  }));
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  let people = loadPeople();
  if (ONLY) {
    people = people.filter((p) => ONLY.has(p.wiki) || ONLY.has(slugify(p.nameEn)));
  }

  const keptEs = [];
  const keptEn = [];
  const report = { kept: [], dropped: [], at: new Date().toISOString() };

  console.log(`people ${people.length}; prefer year >= ${MIN_YEAR}`);

  for (const p of people) {
    const file = `${slugify(p.nameEn)}.jpg`;
    const dest = path.join(outDir, file);
    const raw = path.join(outDir, `_raw_${file}`);
    let done = false;

    // Order already: P18 first, then Commons search (recent years preferred).
    const ordered = await candidatesFor(p.wiki, p.nameEn);

    for (const cand of ordered) {
      try {
        await download(cand.url, raw);
        bake(raw, dest);
        try {
          fs.unlinkSync(raw);
        } catch {
          /* ignore */
        }
        if (!okImage(dest)) {
          try {
            fs.unlinkSync(dest);
          } catch {
            /* ignore */
          }
          continue;
        }

        keptEs.push({
          name: p.nameEs,
          wiki: p.wiki,
          tags: p.tags,
          image: `/portraits/${file}`,
        });
        keptEn.push({
          name: p.nameEn,
          wiki: p.wiki,
          tags: p.tags,
          image: `/portraits/${file}`,
        });
        report.kept.push({
          name: p.nameEs,
          file,
          year: cand.year,
          source: cand.source,
          title: cand.title,
          bytes: fs.statSync(dest).size,
        });
        console.log('KEEP', p.nameEs, cand.year || 'nodate', cand.source, path.basename(cand.title));
        done = true;
        break;
      } catch (e) {
        try {
          if (fs.existsSync(raw)) fs.unlinkSync(raw);
        } catch {
          /* ignore */
        }
        try {
          if (fs.existsSync(dest)) fs.unlinkSync(dest);
        } catch {
          /* ignore */
        }
      }
    }

    if (!done) {
      report.dropped.push({ name: p.nameEs, wiki: p.wiki, reason: 'no-good-commons' });
      console.warn('DROP', p.nameEs);
    }
  }

  if (ONLY) {
    // Merge into existing banks (don't wipe the rest).
    const merge = (rel, kept, nameKey) => {
      const cur = JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
      const dropWikis = new Set([
        ...kept.map((k) => k.wiki),
        ...report.dropped.map((d) => d.wiki),
      ]);
      const next = cur.filter((row) => !dropWikis.has(row.wiki));
      // Insert kept in original relative order at end of filtered list is fine.
      for (const k of kept) next.push(k);
      saveJson(rel, next);
      console.log('merged', rel, '->', next.length);
    };
    merge('frontend/public/data/whoami-es.json', keptEs);
    merge('frontend/public/data/whoami-en.json', keptEn);
    merge('backend/data/whoami-es.json', keptEs);
    merge('backend/data/whoami-en.json', keptEn);
  } else {
    saveJson('frontend/public/data/whoami-es.json', keptEs);
    saveJson('frontend/public/data/whoami-en.json', keptEn);
    saveJson('backend/data/whoami-es.json', keptEs);
    saveJson('backend/data/whoami-en.json', keptEn);
  }
  fs.writeFileSync(
    path.join(root, 'scripts/_commons-rebuild-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(`done keep=${keptEs.length} drop=${report.dropped.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
