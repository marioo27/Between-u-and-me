import { describe, expect, it } from 'vitest';
import {
  RNG_DEFAULT_COUNT,
  bandInterval,
  buildBandGroups,
  buildBandPool,
  buildPool,
  previewPoolValues,
  drawNumbers,
  editBandCeiling,
  isOnStep,
  keepValidSteps,
  stepExampleValues,
  stepsForCeiling,
  suggestBands,
  type Band,
} from './random-number-deal';

function sequentialRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}

function expectPool(min: number, max: number, bands: Band[]): number[] {
  const pool = buildBandPool(min, max, bands);
  expect(Array.isArray(pool), JSON.stringify(pool)).toBe(true);
  if (!Array.isArray(pool)) throw new Error('expected pool');

  expect(bands[bands.length - 1]!.ceiling).toBe(max);
  for (let i = 0; i < bands.length; i += 1) {
    const interval = bandInterval(min, bands, i);
    expect(interval.to).toBe(bands[i]!.ceiling);
    if (i === 0) expect(interval.from).toBe(min);
    else {
      expect(bands[i]!.ceiling).toBeGreaterThan(bands[i - 1]!.ceiling);
      expect(interval.from).toBe(bands[i - 1]!.ceiling);
      expect(interval.includeFrom).toBe(false);
    }
  }

  for (const value of pool) {
    expect(value).toBeGreaterThanOrEqual(min);
    expect(value).toBeLessThanOrEqual(max);
    const bandIndex = bands.findIndex((band, index) => {
      const interval = bandInterval(min, bands, index);
      return interval.includeFrom
        ? value >= interval.from && value <= interval.to
        : value > interval.from && value <= interval.to;
    });
    expect(bandIndex).toBeGreaterThanOrEqual(0);
    expect(bands[bandIndex]!.steps.some((step) => isOnStep(value, step))).toBe(true);
  }

  return pool;
}

function expectDrawsInside(pool: number[], draws: number[]): void {
  for (const value of draws) {
    expect(pool).toContain(value);
  }
}

describe('random-number-deal', () => {
  it('defaults to drawing a single number', () => {
    expect(RNG_DEFAULT_COUNT).toBe(1);
  });

  it('shows a short example sequence under each step', () => {
    expect(stepExampleValues(1, 1, 10, true)).toEqual([1, 2, 3]);
    expect(stepExampleValues(0.5, 1, 10, true)).toEqual([1, 1.5, 2]);
    expect(stepExampleValues(0.1, 1, 10, true)).toEqual([1, 1.1, 1.2]);
    expect(stepExampleValues(5, 1, 10, true)).toEqual([5, 10]);
    expect(stepExampleValues(10, 1, 10, true)).toEqual([10]);
  });

  it('previews a long allowed list from the start and the end of each band', () => {
    const groups = buildBandGroups(1, 10000, suggestBands(1, 10000));
    expect(Array.isArray(groups)).toBe(true);
    if (!Array.isArray(groups)) throw new Error('expected groups');
    expect(groups[0]?.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(previewPoolValues(groups[0]!.values).truncated).toBe(false);
    const last = groups.at(-1)!;
    expect(last.from).toBe(1010);
    expect(last.to).toBe(10000);
    const preview = previewPoolValues(last.values);
    expect(preview.truncated).toBe(true);
    expect(preview.head).toEqual([1010, 1020, 1030]);
    expect(preview.tail).toEqual([9980, 9990, 10000]);
  });

  it('starts each step example at the first number of that band', () => {
    expect(stepExampleValues(10, 1000, 10000, false)).toEqual([1010, 1020, 1030]);
    expect(stepExampleValues(1, 1000, 10000, false)).toEqual([1001, 1002, 1003]);
    expect(stepExampleValues(50, 1000, 10000, false)).toEqual([1050, 1100, 1150]);
    expect(stepExampleValues(10, 1000, 10000, true)).toEqual([1000, 1010, 1020]);
    expect(stepExampleValues(1000, 1, 10, true)).toEqual([]);
  });

  it('offers the same full step list on every ceiling', () => {
    const all = [0.01, 0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000];
    expect(stepsForCeiling(10)).toEqual(all);
    expect(stepsForCeiling(100)).toEqual(all);
    expect(stepsForCeiling(1000)).toEqual(all);
  });

  it('builds inclusive integer, half and multiple-of-five pools', () => {
    expect(buildPool(1, 10, 1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(buildPool(1, 3, 0.5)).toEqual([1, 1.5, 2, 2.5, 3]);
    expect(buildPool(0, 20, 5)).toEqual([0, 5, 10, 15, 20]);
  });

  it('covers a small 1 to 10 range with one chained band', () => {
    const bands = suggestBands(1, 10);
    expect(bands.map((band) => band.ceiling)).toEqual([10]);
    const pool = expectPool(1, 10, bands);
    expect(pool).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expectDrawsInside(pool, drawNumbers(pool, 8, false, [], sequentialRng([0, 0.2, 0.9])).values);
  });

  it('covers 0 to 1 and decimal steps', () => {
    const unit = expectPool(0, 1, [{ ceiling: 1, steps: [0.5] }]);
    expect(unit).toEqual([0, 0.5, 1]);
    const tenths = expectPool(0, 1, [{ ceiling: 1, steps: [0.1] }]);
    expect(tenths[0]).toBe(0);
    expect(tenths.at(-1)).toBe(1);
    expect(tenths).toContain(0.3);
    expect(tenths).not.toContain(0.25);
    expectDrawsInside(tenths, drawNumbers(tenths, 6, true, []).values);
  });

  it('covers medium ranges 1 to 100 and 10 to 500', () => {
    const hundred = expectPool(1, 100, suggestBands(1, 100));
    expect(suggestBands(1, 100).map((band) => band.ceiling)).toEqual([10, 30, 50, 100]);
    expect(hundred[0]).toBe(1);
    expect(hundred.at(-1)).toBe(100);
    expectDrawsInside(hundred, drawNumbers(hundred, 10, false, []).values);

    const mid = expectPool(10, 500, suggestBands(10, 500));
    expect(bandInterval(10, suggestBands(10, 500), 0).from).toBe(10);
    expect(mid.every((value) => value >= 10 && value <= 500)).toBe(true);
    expectDrawsInside(mid, drawNumbers(mid, 10, true, []).values);
  });

  it('covers 100 to 10000 with chained suggested bands', () => {
    const bands = suggestBands(100, 10000);
    expect(bands.map((band) => band.ceiling)).toEqual([1000, 10000]);
    const pool = expectPool(100, 10000, bands);
    expect(pool[0]).toBe(100);
    expect(pool.at(-1)).toBe(10000);
    expect(pool).toContain(201);
    expectDrawsInside(pool, drawNumbers(pool, 12, true, []).values);
  });

  it('unions several steps inside each ceiling band', () => {
    const pool = expectPool(1, 50, [
      { ceiling: 10, steps: [1, 0.5] },
      { ceiling: 20, steps: [1] },
      { ceiling: 50, steps: [5] },
    ]);
    expect(pool).toEqual([
      1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10,
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
      25, 30, 35, 40, 45, 50,
    ]);
    expect(pool).not.toContain(21);
    expect(pool).not.toContain(10.5);
  });

  it('lets each new band only add numbers above the previous ceiling', () => {
    const first = buildBandPool(1, 10, [{ ceiling: 10, steps: [0.5, 1] }]);
    const both = buildBandPool(1, 50, [
      { ceiling: 10, steps: [0.5, 1] },
      { ceiling: 50, steps: [1, 5] },
    ]);
    expect(Array.isArray(first) && Array.isArray(both)).toBe(true);
    if (!Array.isArray(first) || !Array.isArray(both)) return;
    expect(both.slice(0, first.length)).toEqual(first);
    expect(both).toContain(15);
    expect(both).toContain(11);
    expect(both).not.toContain(10.5);
    expect(both.filter((value) => value <= 10)).toEqual(first);
  });

  it('keeps the first band on the chosen ceiling and starts the next band there', () => {
    expect(suggestBands(1, 10).map((band) => band.ceiling)).toEqual([10]);
    expect(bandInterval(1, suggestBands(1, 10), 0)).toEqual({
      from: 1,
      to: 10,
      includeFrom: true,
    });

    const bands = [
      { ceiling: 10, steps: [1] },
      { ceiling: 50, steps: [1, 5] },
    ];
    expect(bandInterval(1, bands, 1)).toEqual({
      from: 10,
      to: 50,
      includeFrom: false,
    });
  });

  it('splits a band when its ceiling is lowered and keeps the leftover range', () => {
    const edited = editBandCeiling(1, 10, [{ ceiling: 10, steps: [1, 0.5] }], 0, 8);
    expect(edited).toEqual({
      max: 10,
      bands: [
        { ceiling: 8, steps: [1, 0.5] },
        { ceiling: 10, steps: [1, 0.5] },
      ],
    });
    if ('error' in edited) return;
    expect(bandInterval(1, edited.bands, 1)).toEqual({
      from: 8,
      to: 10,
      includeFrom: false,
    });
    const pool = expectPool(1, 10, edited.bands);
    expect(pool).toContain(8);
    expect(pool).toContain(9);
    expect(pool).toContain(8.5);
  });

  it('reflows the next band when an intermediate ceiling is raised', () => {
    const edited = editBandCeiling(
      1,
      50,
      [
        { ceiling: 10, steps: [1] },
        { ceiling: 20, steps: [1] },
        { ceiling: 50, steps: [5] },
      ],
      0,
      25,
    );
    expect('error' in edited).toBe(false);
    if ('error' in edited) return;
    expect(edited.bands[0]!.ceiling).toBe(25);
    expect(edited.bands[1]!.ceiling).toBeGreaterThan(25);
    expect(edited.bands.at(-1)!.ceiling).toBe(50);
    expect(bandInterval(1, edited.bands, 1).from).toBe(25);
    expectPool(1, 50, edited.bands);
  });

  it('splits an intermediate ceiling and updates the neighbouring starts', () => {
    const edited = editBandCeiling(
      1,
      100,
      [
        { ceiling: 10, steps: [1, 0.5] },
        { ceiling: 50, steps: [1, 5] },
        { ceiling: 100, steps: [1, 10] },
      ],
      1,
      30,
    );
    expect(edited).toEqual({
      max: 100,
      bands: [
        { ceiling: 10, steps: [1, 0.5] },
        { ceiling: 30, steps: [1, 5] },
        { ceiling: 50, steps: [1, 5] },
        { ceiling: 100, steps: [1, 10] },
      ],
    });
    if ('error' in edited) return;
    expect(bandInterval(1, edited.bands, 1).from).toBe(10);
    expect(bandInterval(1, edited.bands, 2).from).toBe(30);
    expect(bandInterval(1, edited.bands, 3).from).toBe(50);
    expectPool(1, 100, edited.bands);
  });

  it('keeps chosen steps when the ceiling changes', () => {
    expect(keepValidSteps(80, [1, 0.5, 5])).toEqual([1, 0.5, 5]);
    const edited = editBandCeiling(1, 50, [{ ceiling: 50, steps: [1, 0.5] }], 0, 80);
    expect('error' in edited).toBe(false);
    if ('error' in edited) return;
    expect(edited.max).toBe(80);
    expect(edited.bands[0]!.steps).toEqual([1, 0.5]);
  });

  it('rejects a band after its only allowed step is removed', () => {
    expect(buildBandPool(1, 10, [{ ceiling: 10, steps: [] }])).toEqual({ error: 'step' });
    const pool = expectPool(1, 10, [{ ceiling: 10, steps: [1] }]);
    expect(pool).not.toContain(1.5);
    expectDrawsInside(pool, drawNumbers(pool, 5, false, []).values);
  });

  it('rejects ceilings that do not keep rising in order', () => {
    expect(
      buildBandPool(1, 50, [
        { ceiling: 50, steps: [1] },
        { ceiling: 10, steps: [1] },
      ]),
    ).toEqual({ error: 'overlap' });
  });

  it('rejects overlapping ceilings, a missing last ceiling and an empty step', () => {
    expect(
      buildBandPool(1, 20, [
        { ceiling: 10, steps: [1] },
        { ceiling: 10, steps: [1] },
      ]),
    ).toEqual({ error: 'overlap' });
    expect(buildBandPool(1, 20, [{ ceiling: 10, steps: [1] }])).toEqual({ error: 'cover' });
    expect(buildBandPool(1, 10, [{ ceiling: 10, steps: [] }])).toEqual({ error: 'step' });
    expect(buildBandPool(1, 20, [{ ceiling: 20, steps: [25] }])).toEqual({ error: 'step' });
  });

  it('keeps a band usable when one chosen step misses it and another still hits', () => {
    const pool = expectPool(1, 10, [{ ceiling: 10, steps: [1, 1000] }]);
    expect(pool).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(buildBandPool(1, 10, [{ ceiling: 10, steps: [1000] }])).toEqual({ error: 'step' });
    const mixed = expectPool(1, 10000, [
      { ceiling: 10, steps: [0.01, 1, 5, 1000] },
      { ceiling: 30, steps: [1] },
      { ceiling: 50, steps: [1] },
      { ceiling: 100, steps: [1] },
      { ceiling: 1000, steps: [1] },
      { ceiling: 10000, steps: [10] },
    ]);
    expect(mixed).toContain(1.01);
    expect(mixed).toContain(5);
    expect(mixed.at(-1)).toBe(10000);
  });

  it('suggests increasing ceilings up to the chosen max', () => {
    expect(suggestBands(1, 100).map((band) => band.ceiling)).toEqual([10, 30, 50, 100]);
    expect(suggestBands(1, 10000).map((band) => band.ceiling)).toEqual([10, 30, 50, 100, 1000, 10000]);
  });

  it('rejects an inverted range', () => {
    expect(buildPool(10, 1, 1)).toEqual({ error: 'range' });
  });

  it('draws without repeating until the bag is empty', () => {
    const pool = [1, 2, 3];
    const first = drawNumbers(pool, 2, true, [], sequentialRng([0, 0]));
    expect(first.values).toEqual([1, 2]);
    const second = drawNumbers(pool, 2, true, first.used, sequentialRng([0, 0]));
    expect(second.values[0]).toBe(3);
    expect(second.reshuffled).toBe(true);
    expect(second.values).toHaveLength(2);
  });
});
