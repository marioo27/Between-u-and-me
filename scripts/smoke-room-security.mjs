/**
 * Security smoke: no deviceIds in public state, resume token required to
 * spoof an existing device, 6-char codes, rate limit on join/create.
 * Requires API on :3000 (NODE_ENV not production so CORS * is fine).
 */
import { io } from '../frontend/node_modules/socket.io-client/build/esm/index.js';

const API = process.env.API_URL || 'http://localhost:3000';
/** Must match backend/src/rateLimit.ts (20 prod / 200 otherwise). */
const ROOM_ENTRY_LIMIT = process.env.NODE_ENV === 'production' ? 20 : 200;

function client(deviceId) {
  const socket = io(API, { transports: ['websocket'], forceNew: true });
  const state = { current: null };
  socket.on('room:state', (s) => {
    state.current = s;
  });
  const emit = (event, payload = {}) =>
    new Promise((resolve, reject) => {
      socket.timeout(8000).emit(event, payload, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
    });
  return { socket, state, deviceId, emit };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function connect(c) {
  await new Promise((resolve, reject) => {
    c.socket.on('connect', resolve);
    c.socket.on('connect_error', reject);
    setTimeout(() => reject(new Error('connect timeout')), 8000);
  });
}

async function publicStateHygiene() {
  const host = client('secHostAAAA1111xx');
  const guest = client('secGuestBBBB2222');
  await Promise.all([connect(host), connect(guest)]);

  const created = await host.emit('room:create', {
    game: 'nhie',
    deviceId: host.deviceId,
  });
  assert(created.ok, 'create ok');
  assert(typeof created.resumeToken === 'string' && created.resumeToken.length === 64, 'host token');
  const code = created.state.code;
  assert(code.length === 6, `code length 6 got ${code}`);
  assert(!('hostDeviceId' in created.state), 'no hostDeviceId on create');
  assert(!('claims' in created.state), 'no claims map on create');
  assert(Array.isArray(created.state.claimedSeatIds), 'claimedSeatIds array');

  const joined = await guest.emit('room:join', {
    code,
    deviceId: guest.deviceId,
  });
  assert(joined.ok, 'guest join');
  assert(typeof joined.resumeToken === 'string', 'guest token');
  assert(!('hostDeviceId' in joined.state), 'no hostDeviceId for guest');
  assert(!('claims' in joined.state), 'no claims for guest');
  assert(joined.state.youAreHost === false, 'guest not host');

  // Spoof host deviceId without resume token
  const attacker = client(host.deviceId);
  await connect(attacker);
  const stolen = await attacker.emit('room:join', {
    code,
    deviceId: host.deviceId,
  });
  assert(stolen.ok === false, 'spoof without token rejected');
  assert(/resume/i.test(stolen.error || ''), `resume error got: ${stolen.error}`);

  // Legitimate host reconnect with token
  const host2 = client(host.deviceId);
  await connect(host2);
  const rejoin = await host2.emit('room:join', {
    code,
    deviceId: host.deviceId,
    resumeToken: created.resumeToken,
  });
  assert(rejoin.ok, 'host rejoin with token');
  assert(rejoin.state.youAreHost === true, 'host restored');

  host.socket.close();
  guest.socket.close();
  attacker.socket.close();
  host2.socket.close();
  console.log('SECURITY public/resume OK', code);
}

async function setSeatsHygiene() {
  const host = client('secSeatsAAAA1111xx');
  const guest = client('secSeatsBBBB2222yy');
  await Promise.all([connect(host), connect(guest)]);

  const created = await host.emit('room:create', {
    game: 'impostor',
    deviceId: host.deviceId,
  });
  assert(created.ok, 'impostor create ok');
  const code = created.state.code;

  await guest.emit('room:join', {
    code,
    deviceId: guest.deviceId,
  });

  const denied = await guest.emit('room:setSeats', {
    code,
    names: ['A', 'B', 'C'],
  });
  assert(denied.ok === false, 'guest setSeats denied');
  assert(/only host/i.test(denied.error || ''), `host-only got: ${denied.error}`);

  const long = 'X'.repeat(40);
  const truncated = await host.emit('room:setSeats', {
    code,
    names: [long, 'Bob'],
  });
  assert(truncated.ok, 'setSeats with long name ok');
  // Pull fresh state via join with token
  const host2 = client(host.deviceId);
  await connect(host2);
  const rejoin = await host2.emit('room:join', {
    code,
    deviceId: host.deviceId,
    resumeToken: created.resumeToken,
  });
  assert(rejoin.ok, 'rejoin after setSeats');
  const names = (rejoin.state.seats || []).map((s) => s.name);
  assert(names[0] === 'X'.repeat(20), `name truncated to 20 got ${names[0]?.length}`);
  assert(names[1] === 'Bob', 'second seat ok');

  const tooMany = await host2.emit('room:setSeats', {
    code,
    names: Array.from({ length: 13 }, (_, i) => `P${i}`),
  });
  assert(tooMany.ok === false, '13 seats rejected');
  assert(/at most 12/i.test(tooMany.error || ''), `cap error got: ${tooMany.error}`);

  host.socket.close();
  guest.socket.close();
  host2.socket.close();
  console.log('SECURITY setSeats hygiene OK', code);
}

async function rateLimitJoin() {
  let hitLimit = false;
  for (let i = 0; i < ROOM_ENTRY_LIMIT + 5; i += 1) {
    const c = client(`rateLim${String(i).padStart(8, '0')}xx`);
    await connect(c);
    const res = await c.emit('room:join', {
      code: 'ZZZZZZ',
      deviceId: c.deviceId,
    });
    c.socket.close();
    if (res && res.ok === false && /rate limited/i.test(res.error || '')) {
      hitLimit = true;
      break;
    }
  }
  assert(hitLimit, 'expected Rate limited after burst joins');
  console.log('SECURITY rate limit OK');
}

await publicStateHygiene();
await setSeatsHygiene();
await rateLimitJoin();
console.log('SMOKE OK room security');
