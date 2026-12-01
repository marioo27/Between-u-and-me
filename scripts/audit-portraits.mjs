import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
const files = new Set(fs.readdirSync(path.join(root, 'frontend/public/portraits')));

const missing = [];
const broken = [];
for (const c of es) {
  if (!c.image) {
    missing.push(c.name);
    continue;
  }
  const name = c.image.split('/').pop();
  if (!files.has(name)) broken.push([c.name, c.image]);
}

console.log('total', es.length);
console.log('with image', es.length - missing.length);
console.log('MISSING', missing);
console.log('BROKEN', broken);
