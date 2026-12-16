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

/**
 * True if the guess matches any accepted stage name / alias.
 * Exact match after normalize, or guess equals answer with punctuation stripped.
 */
export function matchesSingerAnswer(guess: string, answers: readonly string[]): boolean {
  const g = normalizeSingerGuess(guess);
  if (!g) {
    return false;
  }
  return answers.some((answer) => {
    const a = normalizeSingerGuess(answer);
    return a.length > 0 && g === a;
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
