import { HttpClient } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { I18nService, Locale } from '../../core/i18n/i18n';
import { InAppBackService } from '../../core/navigation/in-app-back';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  filterArtistSuggestions,
  findSuggestedArtist,
  matchesSingerAnswer,
  normalizeSingerGuess,
} from './singer-match';

export type SingerHintType = 'text' | 'crop' | 'silhouette';

export type SingerHint = {
  type: SingerHintType;
  value: string;
  /** Crop window as [x, y, w, h] fractions of the image (0–1). */
  region?: number[];
};

export type SingerGender = 'm' | 'f';

export type SingerCard = {
  realName: string;
  answers: string[];
  hints: SingerHint[];
  image: string;
  gender: SingerGender;
};

type Phase = 'setup' | 'play' | 'reveal';
type LoadState = 'loading' | 'ready' | 'error';

const FILES: Record<Locale, string> = {
  es: '/data/singer-realname-es.json',
  en: '/data/singer-realname-en.json',
};

const BACK_GAME = 'cantante-game';
const BACK_HOWTO = 'cantante-howto';
const BACK_LEAVE = 'cantante-leave';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

@Component({
  imports: [SiteMenu, GameAtmosphere, HomeMark],
  selector: 'app-singer-realname',
  styleUrl: './singer-realname.css',
  templateUrl: './singer-realname.html',
  host: {
    '[style.--atmosphere-paper]': 'atm().paper',
    '[style.--atmosphere-ink]': 'atm().ink',
    '[style.background]': 'atm().paper',
  },
})
export class SingerRealname {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inAppBack = inject(InAppBackService);

  protected readonly t = this.i18n.t;

  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.cantante;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly bank = signal<SingerCard[]>([]);
  protected readonly suggestions = signal<string[]>([]);
  protected readonly phase = signal<Phase>('setup');
  protected readonly remaining = signal<SingerCard[]>([]);
  protected readonly current = signal<SingerCard | null>(null);
  protected readonly guessDraft = signal('');
  protected readonly triedGuesses = signal<string[]>([]);
  protected readonly wrongFlash = signal(false);
  protected readonly notInList = signal(false);
  /** How many hints the player has actually revealed. */
  protected readonly hintsOpened = signal(0);
  /** How many hints are unlocked by wrong guesses (can open later, even several in a row). */
  protected readonly hintsUnlocked = signal(0);
  protected readonly revealWon = signal(false);
  protected readonly confirmLeave = signal(false);
  protected readonly showHowTo = signal(false);
  protected readonly suggestOpen = signal(false);
  protected readonly activeSuggest = signal(0);

  protected readonly openedHints = computed(() => {
    const card = this.current();
    if (!card) {
      return [] as SingerHint[];
    }
    return card.hints.slice(0, this.hintsOpened());
  });

  protected readonly canReveal = computed(() => {
    const card = this.current();
    return !!card && this.hintsOpened() >= card.hints.length && card.hints.length > 0;
  });

  protected readonly canOfferHint = computed(() => {
    const card = this.current();
    return !!card && this.hintsOpened() < this.hintsUnlocked();
  });

  protected readonly hintsAvailable = computed(() =>
    Math.max(0, this.hintsUnlocked() - this.hintsOpened()),
  );

  protected readonly wrongStatus = computed(() => {
    const count = this.hintsAvailable();
    const msg = this.t();
    if (count <= 0) {
      return msg.cantanteWrong;
    }
    const template =
      count === 1 ? msg.cantanteHintsAvailableOne : msg.cantanteHintsAvailableMany;
    return `${msg.cantanteWrong} ${template.replace('{count}', String(count))}`;
  });

  protected readonly stageName = computed(() => this.current()?.answers[0] ?? '');

  protected readonly genderSymbol = computed(() => {
    const gender = this.current()?.gender;
    if (gender === 'f') {
      return '♀';
    }
    if (gender === 'm') {
      return '♂';
    }
    return '';
  });

  protected readonly genderLabel = computed(() => {
    const gender = this.current()?.gender;
    const msg = this.t();
    if (gender === 'f') {
      return msg.cantanteGenderWoman;
    }
    if (gender === 'm') {
      return msg.cantanteGenderMan;
    }
    return '';
  });

  protected readonly filteredSuggestions = computed(() =>
    filterArtistSuggestions(this.guessDraft(), this.suggestions(), 8),
  );

  constructor() {
    this.http
      .get<string[]>('/data/singer-suggest.json')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.suggestions.set(Array.isArray(data) ? data : []),
        error: () => this.suggestions.set([]),
      });

    effect((onCleanup) => {
      const locale = this.i18n.locale();
      this.loadState.set('loading');
      const sub = this.http
        .get<SingerCard[]>(FILES[locale])
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (data) => {
            this.bank.set(Array.isArray(data) ? data : []);
            this.loadState.set('ready');
            if (this.phase() !== 'setup') {
              this.resetToSetup();
            }
          },
          error: () => {
            this.bank.set([]);
            this.loadState.set('error');
          },
        });
      onCleanup(() => sub.unsubscribe());
    });

    this.destroyRef.onDestroy(() => this.inAppBack.detach());
  }

  protected onGuessInput(value: string): void {
    this.guessDraft.set(value);
    this.notInList.set(false);
    this.wrongFlash.set(false);
    this.suggestOpen.set(value.trim().length > 0);
    this.activeSuggest.set(0);
  }

  protected pickSuggestion(name: string): void {
    this.guessDraft.set(name);
    this.suggestOpen.set(false);
    this.notInList.set(false);
    this.activeSuggest.set(0);
    this.submitGuess();
  }

  protected onGuessKeydown(event: KeyboardEvent): void {
    const list = this.filteredSuggestions();
    if (!this.suggestOpen() || list.length === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeSuggest.update((i) => Math.min(i + 1, list.length - 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeSuggest.update((i) => Math.max(i - 1, 0));
      return;
    }
    if (event.key === 'Enter' && this.suggestOpen()) {
      const pick = list[this.activeSuggest()];
      if (pick) {
        event.preventDefault();
        this.pickSuggestion(pick);
        this.submitGuess();
      }
      return;
    }
    if (event.key === 'Escape') {
      this.suggestOpen.set(false);
    }
  }

  protected start(): void {
    const deck = shuffle(this.bank());
    if (deck.length === 0) {
      return;
    }
    this.remaining.set(deck.slice(1));
    this.beginCard(deck[0]!);
    this.phase.set('play');
    this.confirmLeave.set(false);
    this.inAppBack.push(BACK_GAME, () => this.resetToSetup());
  }

  protected submitGuess(): void {
    const card = this.current();
    if (!card || this.phase() !== 'play') {
      return;
    }
    const draft = this.guessDraft().trim();
    if (!draft) {
      return;
    }
    this.suggestOpen.set(false);

    // Correct stage name / alias always wins — even if suggest list is still loading.
    if (matchesSingerAnswer(draft, card.answers)) {
      this.notInList.set(false);
      this.revealWon.set(true);
      this.phase.set('reveal');
      this.guessDraft.set('');
      this.wrongFlash.set(false);
      return;
    }

    const fromList = findSuggestedArtist(draft, this.suggestions());
    if (!fromList) {
      this.notInList.set(true);
      this.wrongFlash.set(false);
      return;
    }

    this.notInList.set(false);
    // Wrong artist from the roster: unlock a hint.
    const key = normalizeSingerGuess(fromList);
    const already = this.triedGuesses().some((g) => normalizeSingerGuess(g) === key);
    if (!already) {
      this.triedGuesses.update((list) => [...list, fromList]);
    }
    this.wrongFlash.set(true);
    const maxHints = card.hints.length;
    if (this.hintsUnlocked() < maxHints) {
      this.hintsUnlocked.update((n) => n + 1);
    }
    this.guessDraft.set('');
  }

  protected openNextHint(): void {
    if (this.hintsOpened() >= this.hintsUnlocked()) {
      return;
    }
    this.hintsOpened.update((n) => n + 1);
  }

  protected revealAnswer(): void {
    if (!this.canReveal()) {
      return;
    }
    this.revealWon.set(false);
    this.phase.set('reveal');
  }

  protected nextCard(): void {
    let pool = this.remaining();
    if (pool.length === 0) {
      pool = shuffle(this.bank());
    }
    if (pool.length === 0) {
      this.resetToSetup();
      return;
    }
    const [next, ...rest] = pool;
    this.remaining.set(rest);
    this.beginCard(next!);
    this.phase.set('play');
  }

  protected beginLeave(): void {
    this.confirmLeave.set(true);
    this.inAppBack.push(BACK_LEAVE, () => this.confirmLeave.set(false));
  }

  protected cancelLeave(): void {
    this.confirmLeave.set(false);
    this.inAppBack.release(BACK_LEAVE);
  }

  protected confirmLeaveYes(): void {
    this.confirmLeave.set(false);
    this.inAppBack.release(BACK_LEAVE);
    this.inAppBack.release(BACK_HOWTO);
    this.inAppBack.release(BACK_GAME);
    this.resetToSetup();
  }

  protected openHowTo(): void {
    this.showHowTo.set(true);
    this.inAppBack.push(BACK_HOWTO, () => this.showHowTo.set(false));
  }

  protected closeHowTo(): void {
    this.showHowTo.set(false);
    this.inAppBack.release(BACK_HOWTO);
  }

  protected cropAxis(hint: SingerHint, index: number): string {
    const region = hint.region ?? [0.4, 0.15, 0.25, 0.25];
    const value = region[index] ?? 0.2;
    if (index === 2 || index === 3) {
      return String(Math.max(0.08, value));
    }
    return String(value);
  }

  private beginCard(card: SingerCard): void {
    this.current.set(card);
    this.guessDraft.set('');
    this.triedGuesses.set([]);
    this.wrongFlash.set(false);
    this.notInList.set(false);
    this.suggestOpen.set(false);
    this.activeSuggest.set(0);
    this.hintsOpened.set(0);
    this.hintsUnlocked.set(0);
    this.revealWon.set(false);
  }

  private resetToSetup(): void {
    this.phase.set('setup');
    this.current.set(null);
    this.remaining.set([]);
    this.guessDraft.set('');
    this.triedGuesses.set([]);
    this.wrongFlash.set(false);
    this.notInList.set(false);
    this.suggestOpen.set(false);
    this.activeSuggest.set(0);
    this.hintsOpened.set(0);
    this.hintsUnlocked.set(0);
    this.revealWon.set(false);
    this.confirmLeave.set(false);
    this.showHowTo.set(false);
  }
}
