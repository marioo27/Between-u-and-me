import { describe, expect, it } from 'vitest';
import {
  advanceFlashcard,
  holdFlashcard,
  releaseFlashcard,
  startFlashcards,
  usesFlashcardReveal,
  visibleFlashcardValue,
} from './random-number-flash';

describe('random-number-flash', () => {
  it('keeps a single number on the simple list', () => {
    expect(usesFlashcardReveal([7])).toBe(false);
    expect(startFlashcards(1).done).toBe(true);
  });

  it('walks several numbers one card at a time and hides the value until held', () => {
    const values = [4, 8, 2];
    expect(usesFlashcardReveal(values)).toBe(true);

    let session = startFlashcards(values.length);
    expect(session.index).toBe(0);
    expect(visibleFlashcardValue(values, session)).toBeNull();

    session = advanceFlashcard(session);
    expect(session.index).toBe(0);

    session = holdFlashcard(session);
    expect(visibleFlashcardValue(values, session)).toBe(4);
    session = releaseFlashcard(session);
    expect(visibleFlashcardValue(values, session)).toBeNull();
    expect(session.seen).toBe(true);

    session = advanceFlashcard(session);
    expect(session.index).toBe(1);
    expect(session.seen).toBe(false);
    expect(visibleFlashcardValue(values, session)).toBeNull();

    session = holdFlashcard(session);
    expect(visibleFlashcardValue(values, session)).toBe(8);
    session = releaseFlashcard(session);
    session = advanceFlashcard(session);
    expect(session.index).toBe(2);

    session = holdFlashcard(session);
    expect(visibleFlashcardValue(values, session)).toBe(2);
    session = releaseFlashcard(session);
    session = advanceFlashcard(session);
    expect(session.done).toBe(true);
    expect(visibleFlashcardValue(values, session)).toBeNull();
  });
});
