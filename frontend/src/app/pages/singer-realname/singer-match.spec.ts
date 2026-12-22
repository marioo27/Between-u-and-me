import { describe, expect, it } from 'vitest';
import {
  filterArtistSuggestions,
  findSuggestedArtist,
  matchesSingerAnswer,
  normalizeSingerGuess,
} from './singer-match';

describe('normalizeSingerGuess', () => {
  it('lowercases, strips accents and collapses spaces', () => {
    expect(normalizeSingerGuess('  Ramón   Luis ')).toBe('ramon luis');
    expect(normalizeSingerGuess('C. Tangana')).toBe('c tangana');
  });

  it('strips bangs used in stage names for comparison helpers', () => {
    expect(normalizeSingerGuess('P!nk')).toBe('pnk');
  });
});

describe('matchesSingerAnswer', () => {
  it('matches aliases ignoring accents and case', () => {
    expect(matchesSingerAnswer('dúki', ['Duki'])).toBe(true);
    expect(matchesSingerAnswer('the weeknd', ['The Weeknd', 'Weeknd'])).toBe(true);
    expect(matchesSingerAnswer('weeknd', ['The Weeknd', 'Weeknd'])).toBe(true);
  });

  it('rejects empty or unrelated guesses', () => {
    expect(matchesSingerAnswer('', ['Duki'])).toBe(false);
    expect(matchesSingerAnswer('Bad Bunny', ['Duki'])).toBe(false);
  });

  it('matches Pink / P!nk via shared answers list', () => {
    expect(matchesSingerAnswer('pink', ['P!nk', 'Pink'])).toBe(true);
    expect(matchesSingerAnswer('P!nk', ['P!nk', 'Pink'])).toBe(true);
  });

  it('matches Pink when answers only list P!nk', () => {
    expect(matchesSingerAnswer('Pink', ['P!nk'])).toBe(true);
    expect(matchesSingerAnswer('P!nk', ['Pink'])).toBe(true);
  });
});

describe('findSuggestedArtist', () => {
  const roster = ['Duki', 'Bad Bunny', 'The Weeknd'];

  it('returns canonical roster name', () => {
    expect(findSuggestedArtist('dúki', roster)).toBe('Duki');
    expect(findSuggestedArtist('the weeknd', roster)).toBe('The Weeknd');
  });

  it('returns null when not in roster', () => {
    expect(findSuggestedArtist('asdf', roster)).toBeNull();
  });
});

describe('filterArtistSuggestions', () => {
  const roster = ['Duki', 'Daddy Yankee', 'Bad Bunny', 'Bad Gyal', 'Drake'];

  it('prefers prefix matches', () => {
    expect(filterArtistSuggestions('bad', roster, 5)).toEqual(['Bad Bunny', 'Bad Gyal']);
  });

  it('returns empty for blank query', () => {
    expect(filterArtistSuggestions('  ', roster)).toEqual([]);
  });

  it('forgives a short typo in the suggestion list', () => {
    expect(filterArtistSuggestions('dukj', ['Duki', 'Drake'])).toContain('Duki');
    expect(filterArtistSuggestions('bad buny', roster)).toContain('Bad Bunny');
  });

  it('does not treat a typo as an exact roster pick', () => {
    expect(findSuggestedArtist('dukj', ['Duki', 'Drake'])).toBeNull();
  });
});
