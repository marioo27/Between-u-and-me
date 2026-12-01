/**
 * Smoke-test Who Am I room assign / visibility / reroll without a live server.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

// Compile-free import via tsx if available; else inline minimal clone using JSON bank.
async function loadWhoamiModule() {
  try {
    return await import(pathToFileUrl(path.join(root, 'backend/src/games/whoami.ts')));
  } catch {
    return null;
  }
}

function pathToFileUrl(p) {
  const { pathToFileURL } = require('url');
  return pathToFileURL(p).href;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function makeRoom(seats) {
  return {
    code: 'TEST',
    game: 'whoami',
    hostDeviceId: 'host',
    phase: 'lobby',
    seats: seats.map((name, i) => ({ id: `s${i}`, name })),
    claims: new Map(),
    deviceBySocket: new Map(),
    socketByDevice: new Map(),
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
    connectedSocketIds: new Set(),
  };
}

async function main() {
  // Prefer running through tsx so we test the real module.
  const { spawnSync } = await import('node:child_process');
  const runner = path.join(root, 'scripts/_smoke-whoami-rooms-run.mts');
  fsWriteRunner(runner);
  const r = spawnSync(
    path.join(root, 'backend/node_modules/.bin/tsx.cmd'),
    [runner],
    { encoding: 'utf8', cwd: root },
  );
  if (r.status !== 0) {
    // fallback: npx tsx
    const r2 = spawnSync('npx', ['tsx', runner], {
      encoding: 'utf8',
      cwd: path.join(root, 'backend'),
      shell: true,
    });
    process.stdout.write(r2.stdout || '');
    process.stderr.write(r2.stderr || '');
    if (r2.status !== 0) process.exit(r2.status || 1);
    return;
  }
  process.stdout.write(r.stdout || '');
  process.stderr.write(r.stderr || '');
  if (r.status !== 0) process.exit(r.status || 1);
}

function fsWriteRunner(runner) {
  const { writeFileSync } = require('fs');
  writeFileSync(
    runner,
    `import {
  startWhoAmI,
  whoamiVisibleFor,
  whoamiStartPlay,
  whoamiRerollCharacter,
} from '../backend/src/games/whoami.ts';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

const room = {
  code: 'TEST',
  game: 'whoami' as const,
  hostDeviceId: 'host',
  phase: 'lobby' as const,
  seats: [
    { id: 's0', name: 'Ana' },
    { id: 's1', name: 'Ben' },
    { id: 's2', name: 'Cris' },
  ],
  claims: new Map(),
  deviceBySocket: new Map(),
  socketByDevice: new Map(),
  createdAt: Date.now(),
  lastActiveAt: Date.now(),
  connectedSocketIds: new Set<string>(),
};

startWhoAmI(room, 'es');
assert(!!room.whoami, 'whoami state');
assert(room.phase === 'claim', 'phase claim');
assert(room.whoami!.characters.size === 3, '3 characters');
assert(room.whoami!.public.rerollsUsed.length === 0, 'no rerolls yet');

const names = [...room.whoami!.characters.values()].map((c) => c.name);
assert(new Set(names).size === 3, 'unique characters');

const vis0 = whoamiVisibleFor(room, ['s0']);
assert(!('s0' in vis0), 'hide own');
assert('s1' in vis0 && 's2' in vis0, 'see others');

whoamiStartPlay(room);
assert(room.phase === 'playing', 'playing');
assert(room.whoami!.public.phase === 'play', 'play phase');

const before = room.whoami!.characters.get('s1')!.name;
whoamiRerollCharacter(room, 's1');
const after = room.whoami!.characters.get('s1')!.name;
assert(after !== before, 'reroll changes character');
assert(room.whoami!.rerollsUsed.has('s1'), 'reroll marked');
assert(room.whoami!.public.rerollsUsed.includes('s1'), 'public reroll');

let blocked = false;
try {
  whoamiRerollCharacter(room, 's1');
} catch {
  blocked = true;
}
assert(blocked, 'second play reroll blocked');

const stillHidden = whoamiVisibleFor(room, ['s1']);
assert(!('s1' in stillHidden), 'still hide own after reroll');
assert(stillHidden.s0?.name || stillHidden.s2?.name, 'others visible');

console.log('SMOKE OK whoami rooms', {
  assigned: names,
  rerolled: { before, after },
  bankOk: true,
});
`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
