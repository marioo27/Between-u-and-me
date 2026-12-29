import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  RNG_DEFAULT_COUNT,
  RNG_MAX_DRAW,
  bandInterval,
  buildBandGroups,
  buildBandPool,
  drawNumbers,
  previewPoolValues,
  editBandCeiling,
  formatDraw,
  stepExampleValues,
  stepsForCeiling,
  suggestBands,
  type Band,
  type PoolError,
} from './random-number-deal';
import {
  advanceFlashcard,
  holdFlashcard,
  releaseFlashcard,
  startFlashcards,
  usesFlashcardReveal,
  visibleFlashcardValue,
  type FlashcardSession,
} from './random-number-flash';

type BandDraft = {
  id: number;
  ceiling: string;
  committed: number;
  steps: number[];
};

@Component({
  imports: [RouterLink, SiteMenu, HomeMark],
  selector: 'app-random-number',
  styleUrl: './random-number.css',
  templateUrl: './random-number.html',
})
export class RandomNumber {
  private readonly i18n = inject(I18nService);
  private nextBandId = 1;
  protected readonly t = this.i18n.t;
  protected readonly locale = this.i18n.locale;

  protected readonly minDraft = signal('1');
  protected readonly maxDraft = signal('10000');
  protected readonly bands = signal<BandDraft[]>(this.draftsFrom(suggestBands(1, 10000)));
  protected readonly count = signal(RNG_DEFAULT_COUNT);
  protected readonly noRepeat = signal(false);
  protected readonly result = signal<number[]>([]);
  protected readonly history = signal<number[]>([]);
  protected readonly used = signal<number[]>([]);
  protected readonly reshuffled = signal(false);
  protected readonly flash = signal<FlashcardSession>(startFlashcards(0));
  protected readonly showPool = signal(false);
  protected readonly openStepsId = signal<number | null>(null);

  protected readonly parsedMin = computed(() => Number(this.minDraft()));
  protected readonly parsedMax = computed(() => Number(this.maxDraft()));

  protected readonly parsedBands = computed<Band[]>(() =>
    this.bands().map((band) => ({
      ceiling: Number(band.ceiling),
      steps: [...band.steps],
    })),
  );

  protected readonly poolState = computed(() =>
    buildBandPool(this.parsedMin(), this.parsedMax(), this.parsedBands()),
  );

  protected readonly poolError = computed<PoolError | null>(() => {
    const pool = this.poolState();
    return Array.isArray(pool) ? null : pool.error;
  });

  protected readonly canDraw = computed(() => Array.isArray(this.poolState()));

  protected readonly allowedNumbers = computed(() => {
    const pool = this.poolState();
    return Array.isArray(pool) ? pool : [];
  });

  protected readonly allowedBandGroups = computed(() => {
    const groups = buildBandGroups(this.parsedMin(), this.parsedMax(), this.parsedBands());
    if (!Array.isArray(groups)) return [];
    return groups.map((group) => {
      const preview = previewPoolValues(group.values);
      return {
        from: group.from,
        to: group.to,
        count: group.values.length,
        head: preview.head,
        tail: preview.tail,
        truncated: preview.truncated,
      };
    });
  });

  protected readonly poolCountLabel = computed(() =>
    this.t().rngPoolCount.replace('{count}', formatDraw(this.allowedNumbers().length, this.locale())),
  );

  protected poolBandTitle(from: number, to: number): string {
    return this.t()
      .rngPoolBand.replace('{from}', this.format(from))
      .replace('{to}', this.format(to));
  }

  protected poolBandCount(count: number): string {
    return this.t().rngPoolBandCount.replace('{count}', formatDraw(count, this.locale()));
  }

  protected readonly flashcardActive = computed(
    () => usesFlashcardReveal(this.result()) && !this.flash().done,
  );

  protected readonly flashcardComplete = computed(
    () => usesFlashcardReveal(this.result()) && this.flash().done,
  );

  protected readonly flashLabel = computed(() =>
    this.t().rngFlashNumber.replace('{n}', String(this.flash().index + 1)),
  );

  protected readonly flashValue = computed(() =>
    visibleFlashcardValue(this.result(), this.flash()),
  );

  protected readonly countOptions = computed(() =>
    Array.from({ length: Math.min(10, RNG_MAX_DRAW) }, (_, i) => i + 1),
  );

  protected bandFrom(index: number): string {
    const min = this.parsedMin();
    const bands = this.parsedBands();
    if (
      Number.isFinite(min) &&
      bands.every((band) => Number.isFinite(band.ceiling)) &&
      bands[index]
    ) {
      return String(bandInterval(min, bands, index).from);
    }
    if (index === 0) return this.minDraft();
    return this.bands()[index - 1]?.ceiling ?? this.minDraft();
  }

  protected sortedSteps(band: BandDraft): number[] {
    return [...band.steps].sort((a, b) => a - b);
  }

  protected stepOptions(band: BandDraft): number[] {
    const offered = stepsForCeiling();
    const extra = band.steps.filter((step) => !offered.includes(step));
    return [...offered, ...extra];
  }

  protected toggleStepsMenu(id: number, event: Event): void {
    event.stopPropagation();
    this.openStepsId.update((current) => (current === id ? null : id));
  }

  @HostListener('document:pointerdown')
  protected closeStepsMenu(): void {
    this.openStepsId.set(null);
  }

  protected stepExample(index: number, step: number): string {
    const min = this.parsedMin();
    const bands = this.parsedBands();
    if (
      !Number.isFinite(min) ||
      !bands[index] ||
      bands.some((band) => !Number.isFinite(band.ceiling))
    ) {
      return '';
    }
    const interval = bandInterval(min, bands, index);
    const values = stepExampleValues(step, interval.from, interval.to, interval.includeFrom).map(
      (value) =>
        new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, useGrouping: false }).format(value),
    );
    if (values.length === 0) return '';
    const copy = this.t();
    if (values.length === 1) return copy.rngStepExampleOne.replace('{a}', values[0]!);
    if (values.length === 2) {
      return copy.rngStepExampleTwo.replace('{a}', values[0]!).replace('{b}', values[1]!);
    }
    return copy.rngStepExample
      .replace('{a}', values[0]!)
      .replace('{b}', values[1]!)
      .replace('{c}', values[2]!);
  }

  protected stepLabel(step: number): string {
    const copy = this.t();
    if (step === 1) return copy.rngStepOne;
    if (step === 0.5) return copy.rngStepHalf;
    if (step === 0.1) return copy.rngStepTenth;
    if (step === 0.01) return copy.rngStepHundredth;
    return copy.rngStepOf.replaceAll('{step}', formatDraw(step, this.locale()));
  }

  protected errorText(): string {
    const err = this.poolError();
    if (err === 'empty') return this.t().rngErrorEmpty;
    if (err === 'tooMany') return this.t().rngErrorTooMany;
    if (err === 'overlap') return this.t().rngErrorOverlap;
    if (err === 'cover') return this.t().rngErrorCover;
    if (err === 'step') return this.t().rngErrorStep;
    if (err === 'bands') return this.t().rngErrorBands;
    if (err === 'range') return this.t().rngErrorRange;
    return '';
  }

  protected format(value: number): string {
    return formatDraw(value, this.locale());
  }

  protected setMin(value: string): void {
    this.minDraft.set(value);
    this.resetBag();
  }

  protected setMax(value: string): void {
    this.maxDraft.set(value);
    const max = Number(value);
    if (Number.isFinite(max)) {
      this.bands.update((bands) => {
        if (bands.length === 0) return bands;
        const next = [...bands];
        const last = next[next.length - 1]!;
        next[next.length - 1] = { ...last, ceiling: value, committed: max };
        return next;
      });
    }
    this.resetBag();
  }

  protected setBandCeiling(id: number, value: string): void {
    this.bands.update((bands) =>
      bands.map((band) => (band.id === id ? { ...band, ceiling: value } : band)),
    );
    this.resetBag();
  }

  protected commitBandCeiling(id: number): void {
    const drafts = this.bands();
    const index = drafts.findIndex((band) => band.id === id);
    if (index < 0) return;

    const nextCeiling = Number(drafts[index]!.ceiling);
    const committed = drafts.map((band) => ({
      ceiling: band.committed,
      steps: [...band.steps],
    }));
    const edited = editBandCeiling(
      this.parsedMin(),
      this.parsedMax(),
      committed,
      index,
      nextCeiling,
    );

    if ('error' in edited) {
      this.bands.update((bands) =>
        bands.map((band) =>
          band.id === id ? { ...band, ceiling: String(band.committed) } : band,
        ),
      );
      this.resetBag();
      return;
    }

    this.maxDraft.set(String(edited.max));
    this.bands.set(this.draftsFromEdited(drafts, edited.bands, index));
    this.resetBag();
  }

  protected toggleBandStep(id: number, step: number, event?: Event): void {
    event?.stopPropagation();
    this.bands.update((bands) =>
      bands.map((band) => {
        if (band.id !== id) return band;
        const has = band.steps.includes(step);
        const steps = has ? band.steps.filter((item) => item !== step) : [...band.steps, step];
        return { ...band, steps };
      }),
    );
    this.resetBag();
  }

  protected removeBand(id: number): void {
    this.bands.update((bands) => bands.filter((band) => band.id !== id));
    const last = this.bands().at(-1);
    if (last) this.maxDraft.set(last.ceiling);
    this.resetBag();
  }

  protected fillBands(): void {
    const min = this.parsedMin();
    const max = this.parsedMax();
    this.bands.set(this.draftsFrom(suggestBands(min, max)));
    this.resetBag();
  }

  protected chooseCount(count: number): void {
    this.count.set(count);
  }

  protected toggleNoRepeat(): void {
    this.noRepeat.update((value) => !value);
    this.resetBag();
  }

  protected togglePool(): void {
    if (!this.canDraw()) return;
    this.showPool.update((value) => !value);
  }

  protected draw(): void {
    const pool = this.poolState();
    if (!Array.isArray(pool)) return;
    const drawn = drawNumbers(pool, this.count(), this.noRepeat(), this.used());
    this.result.set(drawn.values);
    this.used.set(this.noRepeat() ? drawn.used : []);
    this.reshuffled.set(drawn.reshuffled);
    this.flash.set(startFlashcards(drawn.values.length));
    if (!usesFlashcardReveal(drawn.values)) {
      this.history.update((items) => [...drawn.values, ...items].slice(0, 40));
    }
  }

  protected holdStart(event: Event): void {
    event.preventDefault();
    const target = event.currentTarget;
    if (target instanceof HTMLElement && event instanceof PointerEvent) {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
    this.flash.update((session) => holdFlashcard(session));
  }

  protected holdEnd(): void {
    this.flash.update((session) => releaseFlashcard(session));
  }

  protected nextFlashcard(): void {
    this.flash.update((session) => advanceFlashcard(session));
  }

  protected leaveFlashcards(): void {
    this.result.set([]);
    this.flash.set(startFlashcards(0));
    this.reshuffled.set(false);
  }

  protected clearHistory(): void {
    this.history.set([]);
    this.result.set([]);
    this.flash.set(startFlashcards(0));
    this.resetBag();
  }

  private draftsFrom(bands: Band[]): BandDraft[] {
    return bands.map((band) => ({
      id: this.nextBandId++,
      ceiling: String(band.ceiling),
      committed: band.ceiling,
      steps: [...band.steps],
    }));
  }

  private draftsFromEdited(previous: BandDraft[], bands: Band[], editedIndex: number): BandDraft[] {
    return bands.map((band, index) => {
      const reused =
        index < editedIndex
          ? previous[index]
          : index === editedIndex
            ? previous[editedIndex]
            : previous[index - (bands.length - previous.length)];
      return {
        id: reused?.id ?? this.nextBandId++,
        ceiling: String(band.ceiling),
        committed: band.ceiling,
        steps: [...band.steps],
      };
    });
  }

  private resetBag(): void {
    this.used.set([]);
    this.reshuffled.set(false);
  }
}
