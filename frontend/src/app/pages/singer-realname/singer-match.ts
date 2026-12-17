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

/** Typeahead filter: names that start with or contain the query. */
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
  for (const name of suggestions) {
    const n = normalizeSingerGuess(name);
    if (!n) continue;
    if (n.startsWith(q)) {
      starts.push(name);
    } else if (n.includes(q)) {
      contains.push(name);
    }
    if (starts.length >= limit) {
      return starts.slice(0, limit);
    }
  }
  return [...starts, ...contains].slice(0, limit);
}
