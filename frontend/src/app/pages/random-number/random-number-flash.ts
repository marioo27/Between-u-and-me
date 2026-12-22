export type FlashcardSession = {
  total: number;
  index: number;
  holding: boolean;
  seen: boolean;
  done: boolean;
};

/** Several drawn numbers are shown one at a time; a single number stays on the simple list. */
export function usesFlashcardReveal(values: readonly number[]): boolean {
  return values.length > 1;
}

export function startFlashcards(total: number): FlashcardSession {
  const count = Math.max(0, Math.floor(total) || 0);
  return {
    total: count,
    index: 0,
    holding: false,
    seen: false,
    done: count <= 1,
  };
}

export function holdFlashcard(session: FlashcardSession): FlashcardSession {
  if (session.done || session.total <= 1) return session;
  return { ...session, holding: true, seen: true };
}

export function releaseFlashcard(session: FlashcardSession): FlashcardSession {
  return { ...session, holding: false };
}

export function advanceFlashcard(session: FlashcardSession): FlashcardSession {
  if (session.done || !session.seen) return session;
  if (session.index >= session.total - 1) {
    return { ...session, holding: false, done: true };
  }
  return {
    ...session,
    index: session.index + 1,
    holding: false,
    seen: false,
  };
}

/** The secret value is visible only while the current card is held. */
export function visibleFlashcardValue(
  values: readonly number[],
  session: FlashcardSession,
): number | null {
  if (!usesFlashcardReveal(values) || session.done || !session.holding) return null;
  return values[session.index] ?? null;
}
