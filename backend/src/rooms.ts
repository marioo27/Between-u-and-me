import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { GameId, ImpostorSetup, PublicRoomState, Room, Seat } from './types.js';
import { initNhie, nhieNext, nhiePublic } from './games/nhie.js';
import {
  impostorAllSeen,
  impostorGoPlay,
  impostorMarkSeen,
  impostorReveal,
  impostorSecretsFor,
  startImpostorRound,
} from './games/impostor.js';
import {
  startWhoAmI,
  whoamiRerollCharacter,
  whoamiStartPlay,
  whoamiVisibleFor,
} from './games/whoami.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const ROOM_TTL_MS = 1000 * 60 * 60 * 3;
const RESUME_TOKEN_RE = /^[a-f0-9]{64}$/;
/** Match rename/addSeat truncation and Who Am I layout caps. */
export const MAX_SEAT_NAME_LEN = 20;
export const MAX_SEATS = 12;

const rooms = new Map<string, Room>();

function makeCode(): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const bytes = randomBytes(CODE_LENGTH);
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i += 1) {
      code += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  throw new Error('Could not allocate room code');
}

function touch(room: Room): void {
  room.lastActiveAt = Date.now();
}

function seatId(): string {
  return `s_${randomBytes(4).toString('hex')}`;
}

function mintResumeToken(): string {
  return randomBytes(32).toString('hex');
}

function tokensEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/**
 * If this device already has a resume token in the room, require a matching
 * token. Otherwise mint and store a new one. Returns the token for the ack.
 */
export function resolveResumeToken(
  room: Room,
  deviceId: string,
  resumeToken: string | undefined,
): string {
  const existing = room.resumeByDevice.get(deviceId);
  if (existing) {
    const provided = String(resumeToken ?? '').trim();
    if (!RESUME_TOKEN_RE.test(provided) || !tokensEqual(existing, provided)) {
      throw new Error('Invalid resume token');
    }
    return existing;
  }
  const token = mintResumeToken();
  room.resumeByDevice.set(deviceId, token);
  return token;
}

function bindSocket(room: Room, socketId: string, deviceId: string): void {
  const previousSocket = room.socketByDevice.get(deviceId);
  if (previousSocket && previousSocket !== socketId) {
    room.connectedSocketIds.delete(previousSocket);
    room.deviceBySocket.delete(previousSocket);
  }
  room.deviceBySocket.set(socketId, deviceId);
  room.socketByDevice.set(deviceId, socketId);
  room.connectedSocketIds.add(socketId);
}

function deviceOf(room: Room, socketId: string): string {
  const deviceId = room.deviceBySocket.get(socketId);
  if (!deviceId) throw new Error('Unknown device');
  return deviceId;
}

export function isHostSocket(room: Room, socketId: string): boolean {
  return room.hostDeviceId === room.deviceBySocket.get(socketId);
}

function pickHost(room: Room): void {
  if (room.socketByDevice.has(room.hostDeviceId)) return;
  const nextDevice = [...room.socketByDevice.keys()][0];
  if (nextDevice) room.hostDeviceId = nextDevice;
}

export function cleanupRooms(): void {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.lastActiveAt > ROOM_TTL_MS) {
      rooms.delete(code);
    }
  }
}

setInterval(cleanupRooms, 60_000).unref?.();

export function createRoom(
  game: GameId,
  hostSocketId: string,
  deviceId: string,
): { room: Room; resumeToken: string } {
  const code = makeCode();
  const room: Room = {
    code,
    game,
    hostDeviceId: deviceId,
    phase: 'lobby',
    seats: [],
    claims: new Map(),
    resumeByDevice: new Map(),
    deviceBySocket: new Map(),
    socketByDevice: new Map(),
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
    connectedSocketIds: new Set(),
  };
  const resumeToken = resolveResumeToken(room, deviceId, undefined);
  bindSocket(room, hostSocketId, deviceId);
  if (game === 'nhie') {
    initNhie(room, 'es');
  }
  rooms.set(code, room);
  return { room, resumeToken };
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code.toUpperCase());
}

export function joinRoom(
  code: string,
  socketId: string,
  deviceId: string,
  resumeToken?: string,
): { room: Room; resumeToken: string } {
  const room = getRoom(code);
  if (!room) {
    throw new Error('Room not found');
  }
  const token = resolveResumeToken(room, deviceId, resumeToken);
  bindSocket(room, socketId, deviceId);
  pickHost(room);
  touch(room);
  return { room, resumeToken: token };
}

export function leaveSocket(socketId: string): Room[] {
  const touched: Room[] = [];
  for (const room of rooms.values()) {
    if (!room.connectedSocketIds.has(socketId)) continue;
    const deviceId = room.deviceBySocket.get(socketId);
    room.connectedSocketIds.delete(socketId);
    room.deviceBySocket.delete(socketId);
    if (deviceId && room.socketByDevice.get(deviceId) === socketId) {
      room.socketByDevice.delete(deviceId);
      // Keep claims + resume token for deviceId so reconnect restores seats.
    }
    pickHost(room);
    touch(room);
    touched.push(room);
  }
  return touched;
}

export function setSeats(room: Room, names: string[]): void {
  if (room.game === 'nhie') {
    throw new Error('NHIE has no seats');
  }
  if (room.phase !== 'lobby') {
    throw new Error('Cannot edit seats now');
  }
  const cleaned = names
    .map((n) => n.trim().slice(0, MAX_SEAT_NAME_LEN))
    .filter(Boolean);
  if (cleaned.length > MAX_SEATS) {
    throw new Error(`At most ${MAX_SEATS} seats`);
  }
  room.seats = cleaned.map((name) => ({ id: seatId(), name }));
  room.claims.clear();
  touch(room);
}

function deviceOnline(room: Room, deviceId: string): boolean {
  const socketId = room.socketByDevice.get(deviceId);
  return !!socketId && room.connectedSocketIds.has(socketId);
}

export function claimSeats(room: Room, socketId: string, seatIds: string[]): void {
  if (room.game === 'nhie') {
    throw new Error('NHIE has no claims');
  }
  const deviceId = deviceOf(room, socketId);
  const valid = new Set(room.seats.map((s) => s.id));
  const unique = [...new Set(seatIds.filter((id) => valid.has(id)))];

  for (const [otherDevice, claimed] of room.claims) {
    if (otherDevice === deviceId) continue;
    // Offline devices keep claims until someone reclaims — don't block forever
    // after a mobile tab discard that minted a new device id.
    if (!deviceOnline(room, otherDevice)) continue;
    for (const id of unique) {
      if (claimed.includes(id)) {
        throw new Error('Seat already claimed');
      }
    }
  }

  for (const [otherDevice, claimed] of room.claims) {
    if (otherDevice === deviceId) continue;
    if (deviceOnline(room, otherDevice)) continue;
    const left = claimed.filter((id) => !unique.includes(id));
    if (left.length === claimed.length) continue;
    if (left.length === 0) room.claims.delete(otherDevice);
    else room.claims.set(otherDevice, left);
  }

  room.claims.set(deviceId, unique);
  touch(room);
}

function claimedSeatIds(room: Room): string[] {
  const ids = new Set<string>();
  for (const seats of room.claims.values()) {
    for (const id of seats) ids.add(id);
  }
  return [...ids];
}

export function publicState(room: Room, socketId: string): PublicRoomState {
  const deviceId = room.deviceBySocket.get(socketId);
  const yourSeatIds = deviceId ? (room.claims.get(deviceId) ?? []) : [];
  const base: PublicRoomState = {
    code: room.code,
    game: room.game,
    phase: room.phase,
    seats: room.seats,
    claimedSeatIds: claimedSeatIds(room),
    connectedCount: room.connectedSocketIds.size,
    youAreHost: !!deviceId && room.hostDeviceId === deviceId,
    yourSeatIds,
  };

  if (room.game === 'nhie') {
    base.nhie = nhiePublic(room);
  }

  if (room.game === 'impostor' && room.impostor) {
    base.impostor = {
      ...room.impostor.public,
      yourSecrets: impostorSecretsFor(room, yourSeatIds),
    };
  }

  if (room.game === 'whoami' && room.whoami) {
    base.whoami = {
      ...room.whoami.public,
      visibleCharacters: whoamiVisibleFor(room, yourSeatIds),
    };
  }

  return base;
}

export function startGame(
  room: Room,
  socketId: string,
  payload?: {
    locale?: 'es' | 'en';
    impostorSetup?: ImpostorSetup;
  },
): void {
  if (!isHostSocket(room, socketId)) {
    throw new Error('Only host can start');
  }

  if (room.game === 'nhie') {
    initNhie(room, payload?.locale ?? room.nhie?.locale ?? 'es');
    room.phase = 'playing';
    touch(room);
    return;
  }

  if (room.game === 'impostor') {
    const setup = payload?.impostorSetup;
    if (!setup) throw new Error('Missing impostor setup');
    startImpostorRound(room, setup);
    touch(room);
    return;
  }

  if (room.game === 'whoami') {
    startWhoAmI(room, payload?.locale ?? 'es');
    touch(room);
  }
}

export function gameAction(
  room: Room,
  socketId: string,
  action: string,
  data?: Record<string, unknown>,
): void {
  touch(room);

  if (room.game === 'nhie') {
    if (action === 'next') {
      if (!isHostSocket(room, socketId)) throw new Error('Only host advances');
      nhieNext(room);
    }
    return;
  }

  if (room.game === 'impostor') {
    if (action === 'markSeen') {
      const deviceId = deviceOf(room, socketId);
      if (!deviceOnline(room, deviceId)) throw new Error('Not in room');
      const seatId = String(data?.seatId ?? '');
      const yourSeats = new Set(room.claims.get(deviceId) ?? []);
      if (!yourSeats.has(seatId)) throw new Error('Seat not yours');
      impostorMarkSeen(room, seatId);
    } else if (action === 'goPlay') {
      const deviceId = deviceOf(room, socketId);
      if (!deviceOnline(room, deviceId)) throw new Error('Not in room');
      if ((room.claims.get(deviceId) ?? []).length === 0) {
        throw new Error('Not in room');
      }
      if (!impostorAllSeen(room)) {
        throw new Error('Everyone must see their card first');
      }
      impostorGoPlay(room);
    } else if (action === 'revealImpostors') {
      if (!isHostSocket(room, socketId)) throw new Error('Only host reveals');
      impostorReveal(room);
    } else if (action === 'finishClaim') {
      if (!isHostSocket(room, socketId)) throw new Error('Only host continues');
      assertAllSeatsClaimed(room);
      room.phase = 'playing';
      if (room.impostor) room.impostor.public.phase = 'reveal';
    }
    return;
  }

  if (room.game === 'whoami') {
    if (action === 'finishClaim' || action === 'startPlay') {
      if (!isHostSocket(room, socketId)) throw new Error('Only host continues');
      assertAllSeatsClaimed(room);
      whoamiStartPlay(room);
    } else if (action === 'rerollCharacter') {
      if (!isHostSocket(room, socketId)) throw new Error('Only host');
      const seatId = String(data?.seatId ?? '');
      if (!seatId) throw new Error('Missing seat');
      const deviceId = room.deviceBySocket.get(socketId);
      if (!deviceId || !deviceOnline(room, deviceId)) {
        throw new Error('Not in room');
      }
      const yourSeats = new Set(room.claims.get(deviceId) ?? []);
      if (yourSeats.has(seatId)) {
        throw new Error('Cannot reroll your own character');
      }
      whoamiRerollCharacter(room, seatId);
    }
  }
}

/** Every seat must be claimed before leaving the claim phase. */
function assertAllSeatsClaimed(room: Room): void {
  const claimed = new Set<string>();
  for (const seats of room.claims.values()) {
    for (const id of seats) claimed.add(id);
  }
  if (!room.seats.every((s) => claimed.has(s.id))) {
    throw new Error('All seats must be claimed');
  }
}

export function addSeat(room: Room, name: string): Seat {
  if (room.game === 'nhie') throw new Error('NHIE has no seats');
  if (room.phase !== 'lobby') throw new Error('Cannot edit seats now');
  if (room.seats.length >= MAX_SEATS) {
    throw new Error(`At most ${MAX_SEATS} seats`);
  }
  const seat = {
    id: seatId(),
    name: name.trim().slice(0, MAX_SEAT_NAME_LEN) || '·',
  };
  room.seats.push(seat);
  touch(room);
  return seat;
}

export function removeSeat(room: Room, id: string): void {
  if (room.phase !== 'lobby') throw new Error('Cannot edit seats now');
  room.seats = room.seats.filter((s) => s.id !== id);
  for (const [deviceId, seats] of room.claims) {
    room.claims.set(
      deviceId,
      seats.filter((seat) => seat !== id),
    );
  }
  touch(room);
}

export function renameSeat(room: Room, id: string, name: string): void {
  if (room.phase !== 'lobby') throw new Error('Cannot edit seats now');
  const seat = room.seats.find((s) => s.id === id);
  if (!seat) throw new Error('Unknown seat');
  seat.name = name.trim().slice(0, MAX_SEAT_NAME_LEN) || '·';
  touch(room);
}

/** Reorder lobby seats by id list (must match current seats 1:1). */
export function reorderSeats(room: Room, orderedIds: string[]): void {
  if (room.phase !== 'lobby') throw new Error('Cannot edit seats now');
  if (orderedIds.length !== room.seats.length) {
    throw new Error('Seat order mismatch');
  }
  const byId = new Map(room.seats.map((s) => [s.id, s]));
  if (orderedIds.some((id) => !byId.has(id))) {
    throw new Error('Unknown seat');
  }
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new Error('Duplicate seat');
  }
  room.seats = orderedIds.map((id) => byId.get(id)!);
  touch(room);
}
