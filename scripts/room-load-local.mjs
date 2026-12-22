/**
 * Local room load: ~100 Socket.IO clients against localhost:3000.
 * Creates rooms, joins, claims seats, and starts Who Am I.
 * Does not talk to Render. Uses the existing frontend socket.io-client.
 *
 *   node scripts/room-load-local.mjs
 */
import { io } from '../frontend/node_modules/socket.io-client/build/esm/index.js';

const API = process.env.API_URL || 'http://localhost:3000';
const CLIENTS = Number(process.env.LOAD_CLIENTS || 100);
const PER_ROOM = 5;
const ROOMS = Math.ceil(CLIENTS / PER_ROOM);

if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(API)) {
  console.error('Refusing to run: API_URL must be localhost.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function deviceId(n) {
  return `loaddev${String(n).padStart(4, '0')}xxxx`;
}

function client(id) {
  const socket = io(API, { transports: ['websocket'], forceNew: true });
  const state = { current: null, error: null };
  socket.on('room:state', (s) => {
    state.current = s;
  });
  socket.on('room:error', (e) => {
    state.error = e?.message ?? 'room:error';
  });
  const emit = (event, payload = {}) =>
    new Promise((resolve, reject) => {
      socket.timeout(12000).emit(event, payload, (err, res) => {
        if (err) reject(err);
        else if (res && res.ok === false) reject(new Error(res.error || 'fail'));
        else resolve(res);
      });
    });
  return { socket, state, deviceId: id, emit };
}

async function connect(c) {
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('connect timeout')), 10000);
    c.socket.on('connect', () => {
      clearTimeout(t);
      resolve();
    });
    c.socket.on('connect_error', (err) => {
      clearTimeout(t);
      reject(err);
    });
  });
}

async function waitFor(fn, label, ms = 10000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (fn()) return;
    await sleep(40);
  }
  throw new Error(`timeout: ${label}`);
}

async function runRoom(roomIndex, members) {
  const host = members[0];
  const created = await host.emit('room:create', {
    game: 'whoami',
    deviceId: host.deviceId,
  });
  const code = created.state.code;
  for (const guest of members.slice(1)) {
    await guest.emit('room:join', { code, deviceId: guest.deviceId });
  }
  const names = members.map((_, i) => `P${roomIndex}-${i + 1}`);
  await host.emit('room:setSeats', { code, names });
  await host.emit('room:start', { code, locale: 'es' });
  await waitFor(() => host.state.current?.phase === 'claim', `${code} claim`);
  const seats = host.state.current.seats;
  if (seats.length !== members.length) {
    throw new Error(`${code} expected ${members.length} seats, got ${seats.length}`);
  }
  for (let i = 0; i < members.length; i += 1) {
    await members[i].emit('room:claim', { code, seatIds: [seats[i].id] });
  }
  await host.emit('game:action', { code, action: 'finishClaim' });
  await waitFor(
    () => members.every((m) => m.state.current?.phase === 'playing'),
    `${code} playing`,
  );
  return code;
}

const started = Date.now();
const clients = Array.from({ length: CLIENTS }, (_, i) => client(deviceId(i + 1)));
const failures = [];
const codes = [];

try {
  const health = await fetch(`${API}/api/health`);
  if (!health.ok) throw new Error(`health ${health.status}`);

  await Promise.all(clients.map(connect));

  const groups = [];
  for (let r = 0; r < ROOMS; r += 1) {
    groups.push(clients.slice(r * PER_ROOM, r * PER_ROOM + PER_ROOM));
  }

  const results = await Promise.allSettled(
    groups.map((members, i) => runRoom(i + 1, members)),
  );
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') codes.push(result.value);
    else failures.push({ room: i + 1, error: String(result.reason?.message ?? result.reason) });
  });
} catch (err) {
  failures.push({ room: 0, error: String(err?.message ?? err) });
} finally {
  for (const c of clients) c.socket.close();
}

const summary = {
  api: API,
  clients: CLIENTS,
  roomsPlanned: ROOMS,
  roomsOk: codes.length,
  failures,
  ms: Date.now() - started,
};
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exit(1);
