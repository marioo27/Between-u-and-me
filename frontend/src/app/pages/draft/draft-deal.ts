/** Pure deal logic for the local draft tracker (table bids; phone records). */

export type DraftPhase = 'play' | 'done';

export interface DraftPick {
  item: string;
  price: number;
}

export interface DraftPlayerState {
  id: string;
  name: string;
  budget: number;
  picks: DraftPick[];
}

export interface DraftAwardLog {
  item: string;
  playerId: string;
  playerName: string;
  price: number;
}

export interface DraftDeal {
  budgetStart: number;
  slots: number;
  players: [DraftPlayerState, DraftPlayerState];
  /** Remaining items including the one under the hammer. */
  queue: string[];
  phase: DraftPhase;
  log: DraftAwardLog[];
}

export interface CreateDraftDealInput {
  players: [{ id: string; name: string }, { id: string; name: string }];
  items: string[];
  budget?: number;
  slots?: number;
}

/** Slot row for the side-by-side board (filled or empty). */
export type DraftSlotRow = { index: number; pick: DraftPick | null };

export function clampBudget(value: number): number {
  return Math.min(50, Math.max(5, Math.round(value)));
}

export function clampSlots(value: number): number {
  return Math.min(7, Math.max(3, Math.round(value)));
}

export function shuffleCopy<T>(items: readonly T[], random = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

export function freeSlots(player: DraftPlayerState, slots: number): number {
  return Math.max(0, slots - player.picks.length);
}

export function currentItem(deal: DraftDeal): string | null {
  return deal.queue[0] ?? null;
}

export function spent(player: DraftPlayerState, budgetStart: number): number {
  return budgetStart - player.budget;
}

/** Always `slots` rows: filled picks then empty placeholders. */
export function slotRows(player: DraftPlayerState, slots: number): DraftSlotRow[] {
  const rows: DraftSlotRow[] = [];
  for (let i = 0; i < slots; i += 1) {
    rows.push({ index: i + 1, pick: player.picks[i] ?? null });
  }
  return rows;
}

export function createDeal(input: CreateDraftDealInput, random = Math.random): DraftDeal {
  const budget = clampBudget(input.budget ?? 20);
  const slots = clampSlots(input.slots ?? 5);
  const needed = slots * 2;
  if (input.items.length < needed) {
    throw new Error(`Need at least ${needed} items for ${slots} slots`);
  }
  const queue = shuffleCopy(input.items, random).slice(0, needed);
  return {
    budgetStart: budget,
    slots,
    players: [
      { id: input.players[0].id, name: input.players[0].name, budget, picks: [] },
      { id: input.players[1].id, name: input.players[1].name, budget, picks: [] },
    ],
    queue,
    phase: 'play',
    log: [],
  };
}

function cloneDeal(deal: DraftDeal): DraftDeal {
  return {
    ...deal,
    players: [
      { ...deal.players[0], picks: [...deal.players[0].picks] },
      { ...deal.players[1], picks: [...deal.players[1].picks] },
    ],
    queue: [...deal.queue],
    log: [...deal.log],
  };
}

function canStillBuy(player: DraftPlayerState, slots: number): boolean {
  return freeSlots(player, slots) > 0 && player.budget >= 1;
}

function finishIfComplete(deal: DraftDeal): DraftDeal {
  const aFull = freeSlots(deal.players[0], deal.slots) <= 0;
  const bFull = freeSlots(deal.players[1], deal.slots) <= 0;
  const nobodyCanBuy =
    !canStillBuy(deal.players[0], deal.slots) && !canStillBuy(deal.players[1], deal.slots);
  if ((aFull && bFull) || deal.queue.length === 0 || nobodyCanBuy) {
    return { ...deal, phase: 'done', queue: [] };
  }
  return { ...deal, phase: 'play' };
}

/** True if this player can receive the current item at this price. */
export function canRecord(
  deal: DraftDeal,
  playerIndex: 0 | 1,
  price: number,
): boolean {
  if (deal.phase !== 'play') return false;
  if (!currentItem(deal)) return false;
  if (!Number.isFinite(price) || !Number.isInteger(price)) return false;
  const player = deal.players[playerIndex];
  if (freeSlots(player, deal.slots) <= 0) return false;
  if (player.budget <= 0) return false;
  // At least 1 € whenever they still have money.
  if (price < 1 || price > player.budget) return false;
  return true;
}

/**
 * Record a table purchase: player got the current item for `price` (€).
 * Minimum 1 € while the buyer still has budget.
 */
export function recordPurchase(
  deal: DraftDeal,
  playerIndex: 0 | 1,
  price: number,
): DraftDeal {
  const amount = Math.round(price);
  if (!canRecord(deal, playerIndex, amount)) return deal;
  const item = deal.queue[0];
  if (!item) return deal;

  const next = cloneDeal(deal);
  const player = next.players[playerIndex];
  player.budget -= amount;
  player.picks.push({ item, price: amount });
  next.queue = next.queue.slice(1);
  next.log.push({
    item,
    playerId: player.id,
    playerName: player.name,
    price: amount,
  });
  return finishIfComplete(next);
}
