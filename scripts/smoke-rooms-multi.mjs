/**
 * Multi-device room smoke: Who Am I visibility + Impostor secrets per device.
 * Requires API on :3000.
 */
import { io } from '../frontend/node_modules/socket.io-client/build/esm/index.js';

const API = process.env.API_URL || 'http://localhost:3000';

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
        else if (res && res.ok === false) reject(new Error(res.error || 'fail'));
        else resolve(res);
      });
    });
  return { socket, state, deviceId, emit };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
async function waitFor(fn, label, ms = 5000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (fn()) return;
    await sleep(40);
  }
  throw new Error(`timeout: ${label}`);
}

async function whoamiFlow() {
  const host = client('hostwhoami02xxxxxx');
  const guest = client('guestwhoami02xxxxx');
  await Promise.all([
    new Promise((r) => host.socket.on('connect', r)),
    new Promise((r) => guest.socket.on('connect', r)),
  ]);
  const created = await host.emit('room:create', {
    game: 'whoami',
    deviceId: host.deviceId,
  });
  const code = created.state.code;
  await guest.emit('room:join', { code, deviceId: guest.deviceId });
  await host.emit('room:addSeat', { code, name: 'Ana' });
  await host.emit('room:addSeat', { code, name: 'Ben' });
  await host.emit('room:start', { code, locale: 'es' });
  await waitFor(() => host.state.current?.phase === 'claim', 'claim');
  const seats = host.state.current.seats;
  await host.emit('room:claim', { code, seatIds: [seats[0].id] });
  await guest.emit('room:claim', { code, seatIds: [seats[1].id] });
  await host.emit('game:action', { code, action: 'finishClaim' });
  await waitFor(() => guest.state.current?.phase === 'playing', 'playing');
  const hostVis = host.state.current.whoami.visibleCharacters;
  const guestVis = guest.state.current.whoami.visibleCharacters;
  assert(seats[1].id in hostVis && !(seats[0].id in hostVis), 'host vis');
  assert(seats[0].id in guestVis && !(seats[1].id in guestVis), 'guest vis');
  host.socket.close();
  guest.socket.close();
  console.log('WHOAMI OK', code);
}

async function impostorSecretsFlow() {
  const host = client('hostimpostor02xxxxx');
  const g1 = client('guestimpostor11xxxx');
  const g2 = client('guestimpostor12xxxx');
  await Promise.all([
    new Promise((r) => host.socket.on('connect', r)),
    new Promise((r) => g1.socket.on('connect', r)),
    new Promise((r) => g2.socket.on('connect', r)),
  ]);
  const created = await host.emit('room:create', {
    game: 'impostor',
    deviceId: host.deviceId,
  });
  const code = created.state.code;
  await g1.emit('room:join', { code, deviceId: g1.deviceId });
  await g2.emit('room:join', { code, deviceId: g2.deviceId });
  for (const name of ['Ana', 'Ben', 'Cris']) {
    await host.emit('room:addSeat', { code, name });
  }
  await host.emit('room:start', {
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
  await waitFor(() => host.state.current?.phase === 'claim', 'imp claim');
  const seats = host.state.current.seats;
  await host.emit('room:claim', { code, seatIds: [seats[0].id] });
  await g1.emit('room:claim', { code, seatIds: [seats[1].id] });
  await g2.emit('room:claim', { code, seatIds: [seats[2].id] });
  await host.emit('game:action', { code, action: 'finishClaim' });
  await waitFor(() => g1.state.current?.phase === 'playing', 'imp playing');

  const clients = [host, g1, g2];
  for (const c of clients) {
    const st = c.state.current;
    const mine = st.yourSeatIds;
    assert(mine.length === 1, `${c.deviceId} one seat`);
    const secrets = st.impostor?.yourSecrets || {};
    assert(mine[0] in secrets, `${c.deviceId} has secret for claimed seat`);
    const sec = secrets[mine[0]];
    if (sec.isImpostor) {
      assert(sec.revealWord == null, 'impostor word null');
    } else {
      assert(!!sec.revealWord && sec.revealWord.length > 0, `${c.deviceId} civilian word`);
    }
  }

  const foreignSeat = g1.state.current.yourSeatIds[0];
  let foreignBlocked = false;
  try {
    await host.emit('game:action', {
      code,
      action: 'markSeen',
      data: { seatId: foreignSeat },
    });
  } catch {
    foreignBlocked = true;
  }
  assert(foreignBlocked, 'cannot mark another phone seat');

  // Each device marks its own claimed seat, out of setup order.
  const revealOrder = [g2, host, g1];
  for (const holder of revealOrder) {
    const seatId = holder.state.current.yourSeatIds[0];
    await waitFor(
      () => !!holder.state.current.impostor?.yourSecrets?.[seatId],
      `secret live ${seatId}`,
    );
    const sec = holder.state.current.impostor.yourSecrets[seatId];
    const ok = sec.isImpostor || (sec.revealWord && sec.revealWord.length > 0);
    assert(ok, `usable secret for ${holder.deviceId}`);
    await holder.emit('game:action', {
      code,
      action: 'markSeen',
      data: { seatId },
    });
    await waitFor(
      () => (host.state.current.impostor.seenSeatIds || []).includes(seatId),
      `seen ${seatId}`,
    );
  }
  assert(
    (host.state.current.impostor.seenSeatIds || []).length === seats.length,
    'every seat marked seen',
  );

  await g1.emit('game:action', { code, action: 'goPlay' });
  await waitFor(
    () => host.state.current.impostor?.phase === 'play',
    'impostor play',
  );

  host.socket.close();
  g1.socket.close();
  g2.socket.close();
  console.log('IMPOSTOR SECRETS OK', code);
}

await whoamiFlow();
await impostorSecretsFlow();
console.log('SMOKE OK rooms multi');
