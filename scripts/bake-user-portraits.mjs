import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets =
  'C:\\Users\\mario\\.cursor\\projects\\c-Users-mario-Documents-Between-u-and-me\\assets';
const out = path.join(root, 'frontend/public/portraits');
const FF =
  'C:\\Users\\mario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';

const jobs = [
  {
    src: 'images-fdcda766-8d68-4850-b0aa-deb15c8d54de.jpg',
    file: 'candace.jpg',
    names: ['Candace Flynn'],
  },
  {
    src: 'images-906b21cb-929d-4268-9eec-0a73fd786473.jpg',
    file: 'phineas-flynn.jpg',
    names: ['Phineas Flynn'],
  },
  {
    src: 'images-b59ff905-f159-42b6-a102-0976d3b4d880.png',
    file: 'ferb.jpg',
    names: ['Ferb Fletcher'],
  },
  {
    src: 'images-b641c737-116d-4ba6-a8bf-9326c8956ba2.png',
    file: 'perry-the-platypus.jpg',
    names: ['Perry el Ornitorrinco', 'Perry the Platypus'],
  },
  {
    src: 'images-c17967e4-f397-4d96-9ae5-be7f1fdb03af.jpg',
    file: 'woody.jpg',
    names: ['Woody'],
  },
  {
    src: 'images-c5ef3ef9-4f4d-41ee-aaba-185c6618ba6a.jpg',
    file: 'captain-america.jpg',
    names: ['Capitán América', 'Captain America'],
  },
  {
    src: 'Scarlett_Johansson_as_Black_Widow-420aa3ab-48b2-4f76-9a5a-819d6b704c36.jpg',
    file: 'black-widow.jpg',
    names: ['Black Widow'],
  },
  {
    src: 'images-1f935ddd-a067-4031-bc40-9b4da85fec8f.jpg',
    file: 'voldemort.jpg',
    names: ['Voldemort'],
  },
];

function ff(args) {
  const r = spawnSync(FF, ['-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) || 'ffmpeg fail');
}

function patch(file, names) {
  const image = `/portraits/${file}`;
  for (const rel of [
    'frontend/public/data/whoami-es.json',
    'frontend/public/data/whoami-en.json',
    'backend/data/whoami-es.json',
    'backend/data/whoami-en.json',
  ]) {
    const p = path.join(root, rel);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of data) if (names.includes(c.name)) c.image = image;
    fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
  }
}

for (const j of jobs) {
  const src = path.join(assets, j.src);
  if (!fs.existsSync(src)) throw new Error(`missing ${j.src}`);
  const dest = path.join(out, j.file);
  ff([
    '-i',
    src,
    '-vf',
    'scale=640:640:force_original_aspect_ratio=increase,crop=640:640:(iw-ow)/2:0',
    '-q:v',
    '2',
    '-update',
    '1',
    '-frames:v',
    '1',
    dest,
  ]);
  patch(j.file, j.names);
  console.log('OK', j.file, fs.statSync(dest).size);
}

const es = JSON.parse(fs.readFileSync(path.join(root, 'frontend/public/data/whoami-es.json'), 'utf8'));
const check = [
  'Candace Flynn',
  'Phineas Flynn',
  'Ferb Fletcher',
  'Perry el Ornitorrinco',
  'Woody',
  'Capitán América',
  'Black Widow',
  'Voldemort',
];
console.log(
  'linked',
  check.map((n) => {
    const c = es.find((x) => x.name === n);
    return `${n}:${c?.image || 'NONE'}`;
  }),
);
