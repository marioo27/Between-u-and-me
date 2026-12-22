/** Normalize a guess or answer for comparison. */
export function normalizeSingerGuess(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[!¡¿?.,'"’‘]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Letters+digits only after normalize. */
function compactSingerGuess(raw: string): string {
  return normalizeSingerGuess(raw).replace(/[^a-z0-9]+/g, '');
}

/** Fold stage-name quirks (P!nk → pnk → pink) for equality checks. */
function foldStageCompact(compact: string): string {
  return compact === 'pnk' ? 'pink' : compact;
}

/**
 * True if the guess matches any accepted stage name / alias.
 * Exact match after normalize, or folded compact form (handles P!nk / Pink).
 */
export function matchesSingerAnswer(guess: string, answers: readonly string[]): boolean {
  const g = normalizeSingerGuess(guess);
  if (!g) {
    return false;
  }
  const gFold = foldStageCompact(compactSingerGuess(guess));
  return answers.some((answer) => {
    const a = normalizeSingerGuess(answer);
    if (!a) {
      return false;
    }
    if (g === a) {
      return true;
    }
    return gFold.length >= 3 && gFold === foldStageCompact(compactSingerGuess(answer));
  });
}

/** Exact match against a suggestion roster (normalized). */
export function findSuggestedArtist(
  guess: string,
  suggestions: readonly string[],
): string | null {
  const g = normalizeSingerGuess(guess);
  if (!g) {
    return null;
  }
  for (const name of suggestions) {
    if (normalizeSingerGuess(name) === g) {
      return name;
    }
  }
  return null;
}

/** Short typo budget: 0 under 4 letters, then 1, then 2 from 8 letters. */
function typoBudget(length: number): number {
  if (length < 4) return 0;
  if (length < 8) return 1;
  return 2;
}

/** Levenshtein distance, capped so long names stay cheap. */
function editDistance(a: string, b: string, cap: number): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1]! + 1, prev[j]! + 1, prev[j - 1]! + cost);
      if (curr[j]! < rowMin) rowMin = curr[j]!;
    }
    if (rowMin > cap) return cap + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!;
  }
  return prev[b.length]!;
}

/** True when query is within a short typo of the name, its prefix, or a word. */
function nearArtistName(query: string, name: string): boolean {
  const allowed = typoBudget(query.length);
  if (!allowed) return false;
  if (editDistance(query, name, allowed) <= allowed) return true;
  if (name.length > query.length) {
    const prefix = name.slice(0, query.length);
    if (editDistance(query, prefix, allowed) <= allowed) return true;
  }
  for (const token of name.split(' ')) {
    if (token.length >= 4 && editDistance(query, token, allowed) <= allowed) {
      return true;
    }
  }
  return false;
}

/** Typeahead filter: prefix, contains, then a short typo. Submit still needs an exact pick. */
export function filterArtistSuggestions(
  query: string,
  suggestions: readonly string[],
  limit = 8,
): string[] {
  const q = normalizeSingerGuess(query);
  if (!q) {
    return [];
  }
  const starts: string[] = [];
  const contains: string[] = [];
  const near: string[] = [];
  for (const name of suggestions) {
    const n = normalizeSingerGuess(name);
    if (!n) continue;
    if (n.startsWith(q)) {
      starts.push(name);
    } else if (n.includes(q)) {
      contains.push(name);
    } else if (nearArtistName(q, n)) {
      near.push(name);
    }
    if (starts.length >= limit) {
      return starts.slice(0, limit);
    }
  }
  return [...starts, ...contains, ...near].slice(0, limit);
}
