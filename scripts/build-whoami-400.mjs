/**
 * Rebuild Who Am I bank (400) into category folders.
 * Fresh sources only — does not reuse old bank portraits.
 *
 *   node scripts/build-whoami-400.mjs --wipe
 *   node scripts/build-whoami-400.mjs --extract-hf
 *   node scripts/build-whoami-400.mjs --bake-hf
 *   node scripts/build-whoami-400.mjs --write-banks
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { BUCKETS, fullManifest } from './whoami-400-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portraits = path.join(root, 'frontend/public/portraits');
const rawDir = path.join(portraits, '_raw');
const hfDir = path.join(rawDir, 'hf');
const parquetPath = path.join(rawDir, 'celebrity-1000.parquet');
const FF =
  process.env.FFMPEG ||
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const args = new Set(process.argv.slice(2));

function ensureBuckets() {
  for (const b of [...BUCKETS, 'rejects', '_raw']) {
    fs.mkdirSync(path.join(portraits, b), { recursive: true });
  }
  fs.mkdirSync(hfDir, { recursive: true });
}

function wipeOld() {
  const killDirs = ['test', 'rejects', ...BUCKETS, '_raw'];
  for (const d of killDirs) {
    const p = path.join(portraits, d);
    if (!fs.existsSync(p)) continue;
    fs.rmSync(p, { recursive: true, force: true });
    console.log('wiped', d);
  }
  // remove loose jpgs in portraits root
  for (const f of fs.readdirSync(portraits)) {
    if (/\.jpe?g$/i.test(f)) {
      fs.unlinkSync(path.join(portraits, f));
      console.log('removed root', f);
    }
  }
  ensureBuckets();
}

function downloadParquet() {
  ensureBuckets();
  if (fs.existsSync(parquetPath) && fs.statSync(parquetPath).size > 100_000_000) {
    console.log('parquet already present');
    return;
  }
  const url =
    'https://huggingface.co/datasets/tonyassi/celebrity-1000/resolve/main/data/train-00000-of-00001.parquet';
  console.log('downloading HF celebrity-1000 parquet (~190MB)…');
  const r = spawnSync(
    'python',
    [
      '-c',
      `
import urllib.request
url = ${JSON.stringify(url)}
out = ${JSON.stringify(parquetPath)}
urllib.request.urlretrieve(url, out)
print('saved', out)
`,
    ],
    { encoding: 'utf8' },
  );
  console.log(r.stdout || '');
  if (r.status !== 0) {
    console.error(r.stderr);
    process.exit(1);
  }
}

function extractHf() {
  downloadParquet();
  const manifest = fullManifest().filter((e) => e.hfLabel);
  const labels = [...new Set(manifest.map((e) => e.hfLabel))];
  const mapPath = path.join(rawDir, 'hf-label-map.json');
  fs.writeFileSync(mapPath, JSON.stringify({ labels, bySlug: Object.fromEntries(manifest.map((e) => [e.slug, e.hfLabel])) }, null, 2));

  const py = `
import json, os
import pyarrow.parquet as pq
from PIL import Image
import io

parquet = ${JSON.stringify(parquetPath)}
out_dir = ${JSON.stringify(hfDir)}
meta_path = ${JSON.stringify(mapPath)}
meta = json.load(open(meta_path, encoding='utf-8'))
want = set(meta['labels'])
os.makedirs(out_dir, exist_ok=True)

# load once
table = pq.read_table(parquet, columns=['image', 'label'])
# label may be dictionary-encoded int
labels_col = table.column('label')
images_col = table.column('image')

# resolve class names
schema_field = None
# try pandas categorical from parquet metadata
import pyarrow as pa
# Class labels often stored as dictionary
names = None
try:
    # HuggingFace datasets often embeds labels in pandas attributes; here label is struct or dict
    pass
except Exception:
    pass

# Read with pandas for label strings if available
import pandas as pd
df = pq.read_table(parquet).to_pandas()
# df['label'] might be categorical or int
if hasattr(df['label'], 'cat'):
    cat = list(df['label'].cat.categories)
    df['label_name'] = df['label'].cat.rename_categories(cat).astype(str)
elif df['label'].dtype == object:
    df['label_name'] = df['label'].astype(str)
else:
    # try to get names from features.json nearby — fallback: read HF info dump
    names_file = ${JSON.stringify(path.join(root, 'scripts/_hf_celeb_names.txt'))}
    names = [ln.strip() for ln in open(names_file, encoding='utf-8') if ln.strip()]
    df['label_name'] = df['label'].map(lambda i: names[int(i)] if int(i) < len(names) else str(i))

saved = {}
for label in want:
    sub = df[df['label_name'] == label]
    if sub.empty:
        print('MISS', label)
        continue
    # pick middle row as a slightly more stable crop
    row = sub.iloc[len(sub)//2]
    img = row['image']
    # HF parquet image often dict {'bytes':..., 'path':...}
    if isinstance(img, dict) and img.get('bytes') is not None:
        im = Image.open(io.BytesIO(img['bytes'])).convert('RGB')
    elif hasattr(img, 'save'):
        im = img.convert('RGB')
    else:
        print('BADIMG', label, type(img))
        continue
    safe = ''.join(c if c.isalnum() or c in '-_' else '_' for c in label)
    dest = os.path.join(out_dir, safe + '.jpg')
    im.save(dest, 'JPEG', quality=92)
    saved[label] = dest
    print('OK', label, '->', dest)

json.dump(saved, open(os.path.join(out_dir, '_saved.json'), 'w', encoding='utf-8'), indent=2)
print('saved', len(saved), '/', len(want))
`;
  const r = spawnSync('python', ['-c', py], { encoding: 'utf8', maxBuffer: 50_000_000 });
  console.log(r.stdout || '');
  if (r.stderr) console.error(r.stderr);
  if (r.status !== 0) process.exit(1);
}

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

function bakeOne(src, dest) {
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

function bakeHf() {
  ensureBuckets();
  const savedPath = path.join(hfDir, '_saved.json');
  if (!fs.existsSync(savedPath)) {
    console.error('missing HF extract; run --extract-hf first');
    process.exit(1);
  }
  const saved = JSON.parse(fs.readFileSync(savedPath, 'utf8'));
  const manifest = fullManifest();
  let ok = 0;
  let miss = 0;
  for (const e of manifest) {
    if (!e.hfLabel) continue;
    const src = saved[e.hfLabel];
    if (!src || !fs.existsSync(src)) {
      miss += 1;
      continue;
    }
    const dest = path.join(portraits, e.bucket, `${e.slug}.jpg`);
    if (bakeOne(src, dest)) {
      ok += 1;
      console.log('BAKE', e.bucket, e.slug);
    } else {
      console.warn('FAIL bake', e.slug);
      miss += 1;
    }
  }
  console.log(`baked HF ${ok}; missing/fail ${miss}`);
}

function writeBanks() {
  const manifest = fullManifest();
  const es = [];
  const en = [];
  let present = 0;
  for (const e of manifest) {
    const rel = `/portraits/${e.bucket}/${e.slug}.jpg`;
    const abs = path.join(portraits, e.bucket, `${e.slug}.jpg`);
    if (!fs.existsSync(abs)) continue;
    present += 1;
    const wiki = e.name.replace(/\s+/g, '_');
    es.push({ name: e.name, wiki, tags: e.tags, image: rel, role: e.roleEs });
    en.push({
      name: e.nameEn || e.name,
      wiki,
      tags: e.tags,
      image: rel,
      role: e.roleEn,
    });
  }
  const paths = [
    ['frontend/public/data/whoami-es.json', es],
    ['frontend/public/data/whoami-en.json', en],
    ['backend/data/whoami-es.json', es],
    ['backend/data/whoami-en.json', en],
  ];
  for (const [rel, data] of paths) {
    fs.writeFileSync(path.join(root, rel), JSON.stringify(data, null, 2) + '\n');
  }
  console.log(`banks written with ${present}/${manifest.length} portraits present`);
  const pending = manifest.filter((e) => !fs.existsSync(path.join(portraits, e.bucket, `${e.slug}.jpg`)));
  fs.writeFileSync(
    path.join(root, 'scripts/_whoami-400-pending.json'),
    JSON.stringify(
      pending.map((e) => ({ slug: e.slug, name: e.name, bucket: e.bucket, hfLabel: e.hfLabel || null })),
      null,
      2,
    ) + '\n',
  );
  console.log('pending', pending.length, '→ scripts/_whoami-400-pending.json');
}

function status() {
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  for (const b of BUCKETS) {
    const dir = path.join(portraits, b);
    if (!fs.existsSync(dir)) continue;
    counts[b] = fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f)).length;
  }
  console.log(counts);
  console.log(
    'total',
    Object.values(counts).reduce((a, b) => a + b, 0),
  );
}

ensureBuckets();
if (args.has('--wipe')) wipeOld();
if (args.has('--extract-hf')) extractHf();
if (args.has('--bake-hf')) bakeHf();
if (args.has('--write-banks')) writeBanks();
if (args.has('--status') || args.size === 0) status();
