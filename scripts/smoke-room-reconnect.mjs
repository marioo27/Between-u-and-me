/**
 * Mid-game reconnect with resumeToken: host keeps seats/secrets after
 * socket drop + rejoin. Requires API on :3000.
 */
import { io } from '../frontend/node_modules/socket.io-client/build/esm/index.js';

const API = process.env.API_URL || 'http://localhost:3000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function client(deviceId) {
  const socket = io(API, { transports: ['websocket'], forceNew: true });
  const state = { current: null };
  socket.on('room:state', (s) => {
    state.current = s;
  });
  const emit = (event, payload = {}) =>
    new Promise((resolve, reject) => {
      socket.timeout(10000).emit(event, payload, (err, res) => {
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

async function waitFor(fn, label, ms = 8000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (fn()) return;
    await sleep(40);
  }
  throw new Error(`timeout: ${label}`);
}

/** If a prior smoke drained the IP bucket, wait out the window once. */
async function createRoom(host, game) {
  let created = await host.emit('room:create', {
    game,
    deviceId: host.deviceId,
  });
  if (
    !created.ok &&
    /rate limited/i.test(created.error || '') &&
    process.env.NODE_ENV !== 'production'
  ) {
    console.log('create rate-limited; waiting 62s for bucket…');
    await sleep(62_000);
    created = await host.emit('room:create', {
      game,
      deviceId: host.deviceId,
    });
  }
  assert(
    created.ok && created.resumeToken,
    `create failed: ${created.error || 'no token'}`,
  );
  return created;
}

async function impostorReconnect() {
  const host = client('recHostImpostor01');
  const guest = client('recGuestImpostor01');
  await Promise.all([connect(host), connect(guest)]);

  const created = await createRoom(host, 'impostor');
  const code = created.state.code;
  const hostToken = created.resumeToken;

  const joined = await guest.emit('room:join', {
    code,
    deviceId: guest.deviceId,
  });
  assert(joined.ok && joined.resumeToken, 'guest join');
  const guestToken = joined.resumeToken;

  for (const name of ['Ana', 'Ben', 'Cris']) {
    await host.emit('room:addSeat', { code, name });
  }
  const started = await host.emit('room:start', {
    code,
    impostorSetup: {
      selectedCategories: ['animales', 'ciudades', 'comidas', 'objetos'],
      selectedImpostors: 1,
      chaos: false,
      hintMode: 'hint',
      orderMode: 'list',
      discreet: false,
      locale: 'es',
    },
  });
  assert(!started || started.ok !== false, started?.error || 'start');

  await waitFor(() => host.state.current?.phase === 'claim', 'claim');
  const seats = host.state.current.seats;
  await host.emit('room:claim', { code, seatIds: [seats[0].id] });
  await guest.emit('room:claim', { code, seatIds: [seats[1].id] });

  // Third seat: host claims for progress then guest takes? Need 3 claims — use a 3rd client briefly.
  const g2 = client('recGuestImpostor02');
  await connect(g2);
  const j2 = await g2.emit('room:join', { code, deviceId: g2.deviceId });
  assert(j2.ok, 'g2 join');
  await g2.emit('room:claim', { code, seatIds: [seats[2].id] });

  await host.emit('game:action', { code, action: 'finishClaim' });
  await waitFor(() => host.state.current?.phase === 'playing', 'playing');

  const hostSeat = host.state.current.yourSeatIds[0];
  const hostSecretBefore = host.state.current.impostor?.yourSecrets?.[hostSeat];
  assert(!!hostSecretBefore, 'host had secret before drop');

  // Drop host socket mid-game
  host.socket.close();
  await sleep(200);

  // Reconnect same device + resumeToken
  const hostB = client(host.deviceId);
  await connect(hostB);
  const rejoin = await hostB.emit('room:join', {
    code,
    deviceId: host.deviceId,
    resumeToken: hostToken,
  });
  assert(rejoin.ok, `host rejoin: ${rejoin.error}`);
  // pickHost may have moved host to another online device while we were down —
  // resume must still restore seats/secrets for this deviceId.
  assert(rejoin.state.yourSeatIds.includes(hostSeat), 'seat restored');
  assert(
    !!rejoin.state.impostor?.yourSecrets?.[hostSeat],
    'secret restored after reconnect',
  );

  // Guest still ok with their token after host bounce
  guest.socket.close();
  await sleep(100);
  const guestB = client(guest.deviceId);
  await connect(guestB);
  const guestRe = await guestB.emit('room:join', {
    code,
    deviceId: guest.deviceId,
    resumeToken: guestToken,
  });
  assert(guestRe.ok, `guest rejoin: ${guestRe.error}`);
  assert(guestRe.state.yourSeatIds.length === 1, 'guest seat restored');
  assert(
    !!guestRe.state.impostor?.yourSecrets?.[guestRe.state.yourSeatIds[0]],
    'guest secret restored',
  );

  hostB.socket.close();
  guestB.socket.close();
  g2.socket.close();
  console.log('RECONNECT impostor OK', code);
}

await impostorReconnect();
console.log('SMOKE OK room reconnect');
