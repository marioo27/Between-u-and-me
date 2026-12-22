/** Table tool: pick one name, or split names into roughly equal groups. */

export const NAME_DRAW_MIN = 2;
export const NAME_DRAW_MAX = 40;
export const NAME_GROUP_TARGET = 4;

export type NamedPerson = { id: string; name: string };

export type NamePick = {
  id: string;
  name: string;
  used: string[];
  reshuffled: boolean;
};

export function cryptoUnit(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] ?? 0) / 2 ** 32;
}

/** Names that can be drawn or grouped. Blank rows stay in the setup list. */
export function usableNames(people: readonly NamedPerson[]): NamedPerson[] {
  return people
    .map((person) => ({ id: person.id, name: person.name.trim() }))
    .filter((person) => person.name.length > 0);
}

export function canUseNames(people: readonly NamedPerson[]): boolean {
  const count = usableNames(people).length;
  return count >= NAME_DRAW_MIN && count <= NAME_DRAW_MAX;
}

/**
 * Start near groups of about four.
 * 12 names → 3 groups of 4. 13 names → 3 groups, one of them larger.
 */
export function recommendedGroupCount(nameCount: number): number {
  if (nameCount < NAME_DRAW_MIN) return 0;
  const byTarget = Math.round(nameCount / NAME_GROUP_TARGET);
  return clampGroupCount(nameCount, byTarget || 2);
}

export function clampGroupCount(nameCount: number, groupCount: number): number {
  if (nameCount < NAME_DRAW_MIN) return 0;
  const wanted = Math.floor(groupCount) || 2;
  return Math.min(nameCount, Math.max(2, wanted));
}

/** Target size becomes a group count. 12 names and 3 per group → 4 groups. */
export function groupCountForSize(nameCount: number, size: number): number {
  if (nameCount < NAME_DRAW_MIN) return 0;
  const wanted = Math.max(1, Math.floor(size) || 1);
  return clampGroupCount(nameCount, Math.ceil(nameCount / wanted));
}

/** Sizes differ by at most one. The larger groups come first. */
export function groupSizes(nameCount: number, groupCount: number): number[] {
  const groups = clampGroupCount(nameCount, groupCount);
  if (groups === 0) return [];
  const base = Math.floor(nameCount / groups);
  const extra = nameCount % groups;
  return Array.from({ length: groups }, (_, index) => base + (index < extra ? 1 : 0));
}

export function shuffleNames<T>(items: readonly T[], rng: () => number = cryptoUnit): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    const swap = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = swap;
  }
  return copy;
}

export function splitIntoGroups(
  people: readonly NamedPerson[],
  groupCount: number,
  rng: () => number = cryptoUnit,
): NamedPerson[][] {
  const names = usableNames(people);
  const sizes = groupSizes(names.length, groupCount);
  if (sizes.length === 0) return [];
  const shuffled = shuffleNames(names, rng);
  const groups: NamedPerson[][] = [];
  let cursor = 0;
  for (const size of sizes) {
    groups.push(shuffled.slice(cursor, cursor + size));
    cursor += size;
  }
  return groups;
}

export function pickName(
  people: readonly NamedPerson[],
  noRepeat: boolean,
  usedIds: readonly string[],
  rng: () => number = cryptoUnit,
): NamePick | null {
  const names = usableNames(people);
  if (names.length === 0) return null;

  if (!noRepeat) {
    const chosen = names[randomIndex(names.length, rng)]!;
    return { id: chosen.id, name: chosen.name, used: [...usedIds], reshuffled: false };
  }

  const seen = new Set(usedIds);
  let pool = names.filter((person) => !seen.has(person.id));
  let reshuffled = false;
  if (pool.length === 0) {
    pool = names;
    reshuffled = true;
  }
  const chosen = pool[randomIndex(pool.length, rng)]!;
  const used = reshuffled ? [chosen.id] : [...usedIds, chosen.id];
  return { id: chosen.id, name: chosen.name, used, reshuffled };
}

function randomIndex(length: number, rng: () => number): number {
  if (length <= 1) return 0;
  return Math.min(length - 1, Math.floor(rng() * length));
}
