/**
 * Remove Who Am I bank entries + ficcion JPG for given slugs (all 4 banks).
 *   node scripts/purge-fiction-slugs.mjs slug1,slug2
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slugs = String(process.argv[2] || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const BANKS = [
  'frontend/public/data/whoami-es.json',
  'frontend/public/data/whoami-en.json',
  'backend/data/whoami-es.json',
  'backend/data/whoami-en.json',
];
const images = new Set(slugs.map((s) => `/portraits/ficcion/${s}.jpg`));

for (const rel of BANKS) {
  const p = path.join(root, rel);
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  const next = data.filter((e) => !images.has(e.image));
  fs.writeFileSync(p, `${JSON.stringify(next, null, 2)}\n`);
  console.log(rel, data.length - next.length, 'removed');
}
for (const slug of slugs) {
  const f = path.join(root, 'frontend/public/portraits/ficcion', `${slug}.jpg`);
  if (fs.existsSync(f)) {
    fs.unlinkSync(f);
    console.log('deleted', slug);
  }
}