import { describe, expect, it } from 'vitest';
import {
  canUseNames,
  groupCountForSize,
  groupSizes,
  pickName,
  recommendedGroupCount,
  splitIntoGroups,
  usableNames,
  type NamedPerson,
} from './name-draw-deal';

function people(count: number): NamedPerson[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p-${index + 1}`,
    name: `N${index + 1}`,
  }));
}

describe('name-draw-deal', () => {
  it('recommends 3 groups of 4 for 12 names, and still splits 13', () => {
    expect(recommendedGroupCount(12)).toBe(3);
    expect(groupSizes(12, 3)).toEqual([4, 4, 4]);
    expect(groupSizes(12, 4)).toEqual([3, 3, 3, 3]);
    expect(groupSizes(12, 2)).toEqual([6, 6]);
    expect(groupSizes(12, 6)).toEqual([2, 2, 2, 2, 2, 2]);

    expect(recommendedGroupCount(13)).toBe(3);
    expect(groupSizes(13, 3)).toEqual([5, 4, 4]);
    expect(groupSizes(13, 4)).toEqual([4, 3, 3, 3]);
  });

  it('turns a chosen group size into a group count', () => {
    expect(groupCountForSize(12, 4)).toBe(3);
    expect(groupCountForSize(12, 3)).toBe(4);
    expect(groupCountForSize(12, 6)).toBe(2);
    expect(groupCountForSize(12, 2)).toBe(6);
    expect(groupCountForSize(13, 4)).toBe(4);
    expect(groupSizes(13, groupCountForSize(13, 4))).toEqual([4, 3, 3, 3]);
  });

  it('keeps group counts between 2 and the number of names', () => {
    expect(recommendedGroupCount(2)).toBe(2);
    expect(groupSizes(5, 1)).toEqual([3, 2]);
    expect(groupSizes(5, 9)).toEqual([1, 1, 1, 1, 1]);
    expect(canUseNames(people(1))).toBe(false);
    expect(canUseNames([{ id: 'a', name: 'Ana' }, { id: 'b', name: '  ' }])).toBe(false);
    expect(usableNames([{ id: 'a', name: ' Ana ' }, { id: 'b', name: '' }])).toEqual([
      { id: 'a', name: 'Ana' },
    ]);
  });

  it('puts every name in exactly one group', () => {
    const roster = people(13);
    const groups = splitIntoGroups(roster, 3, () => 0.3);
    expect(groups.map((group) => group.length)).toEqual([5, 4, 4]);
    const ids = groups.flat().map((person) => person.id).sort();
    expect(ids).toEqual(roster.map((person) => person.id).sort());
  });

  it('does not repeat a name until the bag is empty', () => {
    const roster = people(3);
    const first = pickName(roster, true, [], () => 0);
    const second = pickName(roster, true, first!.used, () => 0);
    const third = pickName(roster, true, second!.used, () => 0);
    expect(new Set([first!.id, second!.id, third!.id]).size).toBe(3);
    expect(third!.reshuffled).toBe(false);

    const again = pickName(roster, true, third!.used, () => 0);
    expect(again!.reshuffled).toBe(true);
    expect(again!.used).toEqual([again!.id]);
  });
});
