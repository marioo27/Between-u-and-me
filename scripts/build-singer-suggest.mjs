import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const whoami = JSON.parse(
  fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'),
);
const bank = JSON.parse(
  fs.readFileSync(path.join(root, 'frontend/public/data/singer-realname-es.json'), 'utf8'),
);
const extra = JSON.parse(
  fs.readFileSync(path.join(root, 'scripts/singer-suggest-extra.json'), 'utf8'),
);

const names = new Set();

for (const entry of whoami) {
  if (Array.isArray(entry.tags) && entry.tags.includes('music') && entry.name) {
    names.add(String(entry.name).trim());
  }
}
for (const card of bank) {
  for (const a of card.answers ?? []) {
    names.add(String(a).trim());
  }
}
for (const n of extra) {
  const cleaned = String(n).trim();
  if (cleaned) names.add(cleaned);
}

const list = [...names].sort((a, b) => a.localeCompare(b, 'es'));
const out = path.join(root, 'frontend/public/data/singer-suggest.json');
fs.writeFileSync(out, `${JSON.stringify(list, null, 2)}\n`);
console.log(`wrote ${list.length} suggestions -> ${out}`);
