import { describe, expect, it } from 'vitest';
import {
  canRecord,
  createDeal,
  currentItem,
  itemsNeeded,
  nextTurnIndex,
  recordPurchase,
  shuffleCopy,
  slotRows,
} from './draft-deal';

const players = [
  { id: 'a', name: 'Ana' },
  { id: 'b', name: 'Bea' },
] as const;

const threePlayers = [
  { id: 'a', name: 'Ana' },
  { id: 'b', name: 'Bea' },
  { id: 'c', name: 'Cris' },
];

const tenItems = [
  'Piscina',
  'Jacuzzi',
  'Bar',
  'Sauna',
  'Cine',
  'Horno',
  'Hamaca',
  'Tobogán',
  'Fogata',
  'Invernadero',
];

const fifteenItems = [
  ...tenItems,
  'Terraza',
  'Bodega',
  'Gimnasio',
  'Biblioteca',
  'Mirador',
];

function dealFixed(items = tenItems) {
  let i = 0;
  const seq = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const random = () => seq[i++] ?? 0;
  return createDeal({ players: [...players], items, budget: 20, slots: 5 }, random);
}

describe('shuffleCopy', () => {
  it('returns a new array of same length', () => {
    const src = [1, 2, 3];
    const out = shuffleCopy(src, () => 0);
    expect(out).toHaveLength(3);
    expect(out).not.toBe(src);
  });
});

describe('itemsNeeded / nextTurnIndex', () => {
  it('scales queue size with player count', () => {
    expect(itemsNeeded(5, 2)).toBe(10);
    expect(itemsNeeded(5, 3)).toBe(15);
  });

  it('rotates turn around the table', () => {
    expect(nextTurnIndex(3, 0)).toBe(1);
    expect(nextTurnIndex(3, 2)).toBe(0);
  });
});

describe('createDeal', () => {
  it('deals slots×players items and full budgets', () => {
    const deal = dealFixed();
    expect(deal.queue).toHaveLength(10);
    expect(deal.players[0].budget).toBe(20);
    expect(deal.players[1].budget).toBe(20);
    expect(deal.phase).toBe('play');
    expect(currentItem(deal)).toBeTruthy();
  });

  it('supports three players', () => {
    let i = 0;
    const random = () => {
      i += 1;
      return 0;
    };
    const deal = createDeal(
      { players: threePlayers, items: fifteenItems, budget: 20, slots: 5 },
      random,
    );
    expect(deal.players).toHaveLength(3);
    expect(deal.queue).toHaveLength(15);
  });

  it('throws when not enough items', () => {
    expect(() =>
      createDeal({ players: [...players], items: ['a', 'b'], budget: 20, slots: 5 }),
    ).toThrow();
  });

  it('throws with fewer than two named players', () => {
    expect(() =>
      createDeal({
        players: [{ id: 'a', name: 'Ana' }],
        items: tenItems,
        budget: 20,
        slots: 5,
      }),
    ).toThrow();
  });
});

describe('recordPurchase', () => {
  it('awards the current item to a player at the given price', () => {
    let deal = dealFixed();
    const item = currentItem(deal)!;
    expect(canRecord(deal, 1, 7)).toBe(true);
    deal = recordPurchase(deal, 1, 7);
    expect(deal.players[1].picks).toEqual([{ item, price: 7 }]);
    expect(deal.players[1].budget).toBe(13);
    expect(deal.log[0]?.price).toBe(7);
    expect(deal.queue).toHaveLength(9);
  });

  it('rejects 0 € while the buyer still has money', () => {
    const deal = dealFixed();
    expect(canRecord(deal, 0, 0)).toBe(false);
    expect(recordPurchase(deal, 0, 0)).toBe(deal);
  });

  it('blocks overspend and full rosters', () => {
    const deal = dealFixed();
    expect(canRecord(deal, 0, 21)).toBe(false);
    const full = {
      ...deal,
      players: [
        {
          ...deal.players[0],
          picks: [
            { item: 'a', price: 1 },
            { item: 'b', price: 1 },
            { item: 'c', price: 1 },
            { item: 'd', price: 1 },
            { item: 'e', price: 1 },
          ],
        },
        deal.players[1],
      ],
    };
    expect(canRecord(full, 0, 1)).toBe(false);
  });
});

describe('slotRows', () => {
  it('pads empty slots up to the roster size', () => {
    const deal = dealFixed();
    const withOne = recordPurchase(deal, 0, 3);
    const rows = slotRows(withOne.players[0], 5);
    expect(rows).toHaveLength(5);
    expect(rows[0]?.pick?.price).toBe(3);
    expect(rows[1]?.pick).toBeNull();
    expect(rows[4]?.index).toBe(5);
  });
});
