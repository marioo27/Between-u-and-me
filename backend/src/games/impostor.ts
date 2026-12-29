import { readFileSync } from 'node:fs';
import { dataFile } from '../dataPath.js';
import type { ImpostorSetup, ImpostorSeatSecret, Room } from '../types.js';
import { dealRound, type ImpostorWordBank } from './impostorDeal.js';

function loadBank(locale: 'es' | 'en'): ImpostorWordBank {
  const file = locale === 'es' ? 'impostor-es.json' : 'impostor-en.json';
  return JSON.parse(readFileSync(dataFile(file), 'utf8')) as ImpostorWordBank;
}

export function startImpostorRound(room: Room, setup: ImpostorSetup): void {
  if (room.seats.length < 3) {
    throw new Error('Need at least 3 players');
  }
  const bank = loadBank(setup.locale);
  const dealt = dealRound({
    names: room.seats.map((s) => s.name),
    selectedCategories: setup.selectedCategories,
    bank,
    selectedImpostors: setup.selectedImpostors,
    chaos: setup.chaos,
    hintMode: setup.hintMode,
    orderMode: setup.orderMode ?? 'list',
    discreet: setup.discreet,
  });

  const secrets = new Map<string, ImpostorSeatSecret>();
  room.seats.forEach((seat, index) => {
    const p = dealt.players[index]!;
    secrets.set(seat.id, {
      isImpostor: p.isImpostor,
      revealWord: p.revealWord,
      revealHintMode: p.revealHintMode,
      revealCategory: p.revealCategory,
      revealHintWord: p.revealHintWord,
    });
  });

  const starterSeatId = room.seats[dealt.starterIndex]?.id ?? null;

  room.impostor = {
    setup,
    secrets,
    public: {
      phase: 'reveal',
      seenSeatIds: [],
      starterSeatId,
      impostorSeatIds: null,
      setup,
    },
  };
  room.phase = 'claim';
  room.claims.clear();
}

export function impostorMarkSeen(room: Room, seatId: string): void {
  const imp = room.impostor;
  if (!imp || imp.public.phase !== 'reveal') {
    throw new Error('Not revealing');
  }
  if (!room.seats.some((s) => s.id === seatId)) {
    throw new Error('Unknown seat');
  }
  if (imp.public.seenSeatIds.includes(seatId)) {
    throw new Error('Already seen');
  }
  imp.public.seenSeatIds = [...imp.public.seenSeatIds, seatId];
}

export function impostorAllSeen(room: Room): boolean {
  const seen = new Set(room.impostor?.public.seenSeatIds ?? []);
  return room.seats.length > 0 && room.seats.every((s) => seen.has(s.id));
}

export function impostorGoPlay(room: Room): void {
  const imp = room.impostor;
  if (!imp) return;
  if (!impostorAllSeen(room)) {
    throw new Error('Everyone must see their card first');
  }
  imp.public.phase = 'play';
  room.phase = 'playing';
}

export function impostorReveal(room: Room): void {
  const imp = room.impostor;
  if (!imp) return;
  const ids: string[] = [];
  for (const [seatId, secret] of imp.secrets) {
    if (secret.isImpostor) ids.push(seatId);
  }
  imp.public.impostorSeatIds = ids;
  imp.public.phase = 'revealed';
  room.phase = 'revealed';
}

export function impostorSecretsFor(
  room: Room,
  seatIds: string[],
): Record<string, ImpostorSeatSecret> {
  const out: Record<string, ImpostorSeatSecret> = {};
  const secrets = room.impostor?.secrets;
  if (!secrets) return out;
  for (const id of seatIds) {
    const s = secrets.get(id);
    if (s) out[id] = s;
  }
  return out;
}
