export const RNG_MIN_BOUND = -1_000_000;
export const RNG_MAX_BOUND = 1_000_000;
export const RNG_MAX_POOL = 100_000;
export const RNG_MAX_DRAW = 20;
export const RNG_MAX_BANDS = 12;
export const RNG_DEFAULT_COUNT = 1;

export type PoolError =
  | 'range'
  | 'empty'
  | 'tooMany'
  | 'overlap'
  | 'cover'
  | 'step'
  | 'bands';

export type Band = {
  ceiling: number;
  steps: number[];
};

export type BandPoolGroup = {
  from: number;
  to: number;
  values: number[];
};

export type PoolPreview = {
  head: number[];
  tail: number[];
  truncated: boolean;
};

export const RNG_POOL_PREVIEW_LIMIT = 12;
export const RNG_POOL_PREVIEW_EDGE = 3;

export type DrawResult = {
  values: number[];
  used: number[];
  reshuffled: boolean;
};

const SUGGESTED_CEILINGS = [10, 30, 50, 100, 1_000, 10_000, 50_000, 100_000, 1_000_000];

export const RNG_STEP_OPTIONS = [0.01, 0.1, 0.5, 1, 5, 10, 50, 100, 500, 1_000];

/** Every band can use the same step list, from hundredths up to thousands. */
export function stepsForCeiling(_max?: number): number[] {
  return [...RNG_STEP_OPTIONS];
}

function scaleFor(step: number): number {
  const text = String(step);
  const dot = text.indexOf('.');
  return dot < 0 ? 1 : 10 ** (text.length - dot - 1);
}

/** First sample values for a step, starting at the first number this band can actually draw. */
export function stepExampleValues(
  step: number,
  from: number,
  to: number,
  includeFrom: boolean,
): number[] {
  return valuesForStep(from, to, step, includeFrom).slice(0, 3);
}

export function isOnStep(value: number, step: number): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return false;
  const scale = Math.max(scaleFor(step), 100);
  const valueTicks = Math.round(value * scale);
  const stepTicks = Math.round(step * scale);
  if (stepTicks <= 0) return false;
  return Math.abs(value * scale - valueTicks) < 1e-6 && valueTicks % stepTicks === 0;
}

function sameNumber(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-8;
}

function valueKey(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Multiples of `step` inside [from, to], optionally excluding the lower bound. */
export function valuesForStep(
  from: number,
  to: number,
  step: number,
  includeFrom: boolean,
): number[] {
  if (!Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step) || step <= 0 || from > to) {
    return [];
  }

  const scale = Math.max(scaleFor(step), 100);
  const stepTicks = Math.round(step * scale);
  if (stepTicks <= 0) return [];

  const fromTicks = Math.round(from * scale);
  const toTicks = Math.round(to * scale);
  let first = Math.ceil(fromTicks / stepTicks) * stepTicks;
  if (!includeFrom && first === fromTicks) first += stepTicks;
  const last = Math.floor(toTicks / stepTicks) * stepTicks;
  if (first > last) return [];

  const values: number[] = [];
  for (let tick = first; tick <= toTicks && tick <= last; tick += stepTicks) {
    values.push(tick / scale);
  }
  return values;
}

export function buildPool(min: number, max: number, step: number): number[] | { error: PoolError } {
  return buildBandPool(min, max, [{ ceiling: max, steps: [step] }]);
}

export function bandInterval(
  min: number,
  bands: readonly Band[],
  index: number,
): { from: number; to: number; includeFrom: boolean } {
  const to = bands[index]!.ceiling;
  if (index === 0) return { from: min, to, includeFrom: true };
  return { from: bands[index - 1]!.ceiling, to, includeFrom: false };
}

export function buildBandPool(
  min: number,
  max: number,
  bands: readonly Band[],
): number[] | { error: PoolError } {
  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min > max ||
    min < RNG_MIN_BOUND ||
    max > RNG_MAX_BOUND
  ) {
    return { error: 'range' };
  }
  if (bands.length === 0 || bands.length > RNG_MAX_BANDS) {
    return { error: 'bands' };
  }

  // Keep the given order: each new band may only extend the range upward.
  for (let i = 0; i < bands.length; i += 1) {
    const band = bands[i]!;
    if (!Number.isFinite(band.ceiling) || band.ceiling < min || band.ceiling > max) {
      return { error: 'range' };
    }
    if (band.steps.length === 0) return { error: 'step' };
    if (band.steps.some((step) => !Number.isFinite(step) || step <= 0)) {
      return { error: 'step' };
    }
    if (i > 0 && !(band.ceiling > bands[i - 1]!.ceiling)) {
      return { error: 'overlap' };
    }
  }

  if (!sameNumber(bands[bands.length - 1]!.ceiling, max)) {
    return { error: 'cover' };
  }
  if (bands[0]!.ceiling < min) {
    return { error: 'cover' };
  }

  const seen = new Set<number>();
  const pool: number[] = [];

  for (let i = 0; i < bands.length; i += 1) {
    const band = bands[i]!;
    const interval = bandInterval(min, bands, i);
    const bandValues = new Set<number>();

    for (const step of band.steps) {
      const values = valuesForStep(interval.from, interval.to, step, interval.includeFrom);
      // A step that misses this band is fine when another selected step still hits it.
      for (const value of values) {
        // Later bands must not rewrite values already covered by earlier ceilings.
        if (i > 0 && !(value > interval.from)) return { error: 'overlap' };
        bandValues.add(valueKey(value));
      }
    }

    if (bandValues.size === 0) return { error: 'step' };
    for (const value of [...bandValues].sort((a, b) => a - b)) {
      if (seen.has(value)) continue;
      seen.add(value);
      pool.push(value);
    }
  }

  if (pool.length === 0) return { error: 'empty' };
  if (pool.length > RNG_MAX_POOL) return { error: 'tooMany' };
  return pool;
}

/** Allowed numbers split by band, for the readable list. */
export function buildBandGroups(
  min: number,
  max: number,
  bands: readonly Band[],
): BandPoolGroup[] | { error: PoolError } {
  const pool = buildBandPool(min, max, bands);
  if (!Array.isArray(pool)) return pool;

  return bands.map((band, index) => {
    const interval = bandInterval(min, bands, index);
    const values = pool.filter((value) =>
      interval.includeFrom
        ? value >= interval.from && value <= interval.to
        : value > interval.from && value <= interval.to,
    );
    return {
      from: values[0] ?? interval.from,
      to: values.at(-1) ?? interval.to,
      values,
    };
  });
}

/** Short preview of a long band: first numbers, then the last ones. */
export function previewPoolValues(
  values: readonly number[],
  limit = RNG_POOL_PREVIEW_LIMIT,
  edge = RNG_POOL_PREVIEW_EDGE,
): PoolPreview {
  if (values.length <= limit) {
    return { head: [...values], tail: [], truncated: false };
  }
  return {
    head: values.slice(0, edge),
    tail: values.slice(-edge),
    truncated: true,
  };
}

function defaultStepsForCeiling(ceiling: number): number[] {
  return ceiling > 1_000 ? [10] : [1];
}

function cloneBands(bands: readonly Band[]): Band[] {
  return bands.map((band) => ({ ceiling: band.ceiling, steps: [...band.steps] }));
}

/** Keep selected steps that the new ceiling still offers; otherwise fall back to the default. */
export function keepValidSteps(ceiling: number, steps: readonly number[]): number[] {
  const offered = stepsForCeiling(ceiling);
  const kept = steps.filter((step) => offered.includes(step));
  return kept.length > 0 ? kept : defaultStepsForCeiling(ceiling);
}

function floorBefore(min: number, bands: readonly Band[], index: number): number {
  return index === 0 ? min : bands[index - 1]!.ceiling;
}

function raiseLaterBands(bands: Band[], fromIndex: number, max: number): number {
  for (let i = fromIndex; i < bands.length; i += 1) {
    const prev = bands[i - 1]!.ceiling;
    if (bands[i]!.ceiling > prev) continue;
    const ceiling = i === bands.length - 1 ? Math.max(max, prev + 1) : prev + 1;
    bands[i] = {
      ceiling,
      steps: keepValidSteps(ceiling, bands[i]!.steps),
    };
  }

  const last = bands[bands.length - 1]!;
  const prev = bands.length > 1 ? bands[bands.length - 2]!.ceiling : Number.NEGATIVE_INFINITY;
  if (last.ceiling < max || !(last.ceiling > prev)) {
    last.ceiling = Math.max(max, prev + 1);
    last.steps = keepValidSteps(last.ceiling, last.steps);
  }
  return last.ceiling;
}

/**
 * Edit one ceiling by hand.
 * Lowering splits the band and inserts the leftover range.
 * Raising reflows any later band that would otherwise overlap.
 */
export function editBandCeiling(
  min: number,
  max: number,
  bands: readonly Band[],
  index: number,
  nextCeiling: number,
): { max: number; bands: Band[] } | { error: PoolError } {
  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    !Number.isFinite(nextCeiling) ||
    index < 0 ||
    index >= bands.length
  ) {
    return { error: 'range' };
  }

  const current = bands[index]!;
  if (sameNumber(nextCeiling, current.ceiling)) {
    return { max, bands: cloneBands(bands) };
  }

  const floor = floorBefore(min, bands, index);
  const aboveFloor = index === 0 ? nextCeiling >= min : nextCeiling > floor;
  if (!aboveFloor) return { error: 'overlap' };

  if (nextCeiling < current.ceiling) {
    if (bands.length >= RNG_MAX_BANDS) return { error: 'bands' };
    const next = cloneBands(bands);
    next[index] = {
      ceiling: nextCeiling,
      steps: keepValidSteps(nextCeiling, current.steps),
    };
    next.splice(index + 1, 0, {
      ceiling: current.ceiling,
      steps: keepValidSteps(current.ceiling, current.steps),
    });
    return { max, bands: next };
  }

  const next = cloneBands(bands);
  next[index] = {
    ceiling: nextCeiling,
    steps: keepValidSteps(nextCeiling, current.steps),
  };
  let nextMax = max;
  if (index === next.length - 1) {
    nextMax = nextCeiling;
  } else {
    nextMax = raiseLaterBands(next, index + 1, max);
  }
  if (next[next.length - 1]!.ceiling > nextMax) nextMax = next[next.length - 1]!.ceiling;
  return { max: nextMax, bands: next };
}

/** Suggested ceilings so a wide range stays on guessable values. */
export function suggestBands(min: number, max: number): Band[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return [{ ceiling: max, steps: [1] }];
  }

  const bands: Band[] = [];
  for (const ceiling of SUGGESTED_CEILINGS) {
    // A ceiling at the start would make the first band cover nothing useful,
    // and the next band would begin at the range start instead of that ceiling.
    if (ceiling <= min || ceiling > max) continue;
    if (bands.some((band) => sameNumber(band.ceiling, ceiling))) continue;
    bands.push({ ceiling, steps: defaultStepsForCeiling(ceiling) });
  }
  if (bands.length === 0 || !sameNumber(bands[bands.length - 1]!.ceiling, max)) {
    bands.push({ ceiling: max, steps: defaultStepsForCeiling(max) });
  }
  return bands;
}

export function cryptoUnit(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] ?? 0) / 2 ** 32;
}

function randomIndex(length: number, rng: () => number): number {
  if (length <= 1) return 0;
  return Math.min(length - 1, Math.floor(rng() * length));
}

export function drawNumbers(
  pool: number[],
  count: number,
  noRepeat: boolean,
  used: readonly number[],
  rng: () => number = cryptoUnit,
): DrawResult {
  const take = Math.max(1, Math.min(RNG_MAX_DRAW, Math.floor(count) || 1));
  if (pool.length === 0) {
    return { values: [], used: [...used], reshuffled: false };
  }

  if (!noRepeat) {
    const values = Array.from({ length: take }, () => pool[randomIndex(pool.length, rng)]!);
    return { values, used: [...used], reshuffled: false };
  }

  const seen = new Set(used);
  let remaining = pool.filter((value) => !seen.has(value));
  let reshuffled = false;
  const values: number[] = [];

  for (let i = 0; i < take; i += 1) {
    if (remaining.length === 0) {
      seen.clear();
      remaining = [...pool];
      reshuffled = true;
    }
    const index = randomIndex(remaining.length, rng);
    const value = remaining[index]!;
    values.push(value);
    seen.add(value);
    remaining.splice(index, 1);
  }

  return { values, used: [...seen], reshuffled };
}

export function formatDraw(value: number, locale: 'es' | 'en'): string {
  return new Intl.NumberFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(value);
}
