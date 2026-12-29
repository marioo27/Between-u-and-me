import { HttpClient } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { I18nService, Locale } from '../../core/i18n/i18n';
import { InAppBackService } from '../../core/navigation/in-app-back';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import { CategoryTicketStrip } from '../../shared/category-ticket-strip/category-ticket-strip';
import { HomeMark } from '../../shared/home-mark/home-mark';
import {
  PlayerSetupList,
  type SetupListRestore,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  DealtPlayer,
  ImpostorHintMode,
  ImpostorRound,
  ImpostorWordBank,
  PLAYER_NAME_MAX,
  clampSelectedImpostors,
  clipGraphemes,
  dealRound,
  graphemeLength,
  listCategories,
  maxImpostors,
} from './impostor-deal';

type Phase = 'setup' | 'reveal' | 'play' | 'revealed';
type LoadState = 'loading' | 'ready' | 'error';
type EndConfirm = 'idle' | 'one' | 'two';
type SetupPlayer = { id: string; name: string };

let setupPlayerSeq = 0;
function nextSetupPlayerId(): string {
  setupPlayerSeq += 1;
  return `p-${setupPlayerSeq}`;
}

const WORD_FILES: Record<Locale, string> = {
  es: '/data/impostor-es.json',
  en: '/data/impostor-en.json',
};

const BACK_GAME = 'impostor-game';
const BACK_HOWTO = 'impostor-howto';
const BACK_END = 'impostor-end';

@Component({
  imports: [RouterLink, SiteMenu, GameAtmosphere, PlayerSetupList, CategoryTicketStrip, HomeMark],
  selector: 'app-impostor',
  styleUrl: './impostor.css',
  templateUrl: './impostor.html',
  host: {
    '[style.--atmosphere-paper]': 'atm().paper',
    '[style.--atmosphere-ink]': 'atm().ink',
    '[style.background]': 'atm().paper',
  },
})
export class Impostor {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inAppBack = inject(InAppBackService);

  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.impostor;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly t = this.i18n.t;
  protected readonly nameMax = PLAYER_NAME_MAX;

  protected readonly loadState = signal<LoadState>('loading');
  protected readonly bank = signal<ImpostorWordBank>({});
  protected readonly categories = signal<string[]>([]);
  protected readonly selectedCategories = signal<string[]>([]);
  protected readonly players = signal<SetupPlayer[]>([]);
  protected readonly nameDraft = signal('');
  protected readonly nameTouched = signal(false);
  protected readonly nameNeedError = computed(
    () => this.nameTouched() && !this.nameDraft().trim(),
  );
  protected readonly selectedImpostors = signal(1);
  protected readonly categoriesOpen = signal(false);
  protected readonly chaos = signal(false);
  protected readonly hintMode = signal<ImpostorHintMode>('hint');
  protected readonly discreet = signal(false);
  protected readonly phase = signal<Phase>('setup');
  protected readonly round = signal<ImpostorRound | null>(null);
  /** Seat id whose card is open; null while the name list is showing. */
  protected readonly selectedRevealId = signal<string | null>(null);
  /** Names that already finished their reveal. */
  protected readonly seenRevealIds = signal<ReadonlySet<string>>(new Set());
  protected readonly holding = signal(false);
  /** True after the current player has opened the card at least once. */
  protected readonly hasRevealed = signal(false);
  protected readonly showHowTo = signal(false);
  protected readonly endConfirm = signal<EndConfirm>('idle');
  protected readonly impostorsShown = signal(false);

  protected readonly names = computed(() => this.players().map((p) => p.name));
  protected readonly maxImp = computed(() => maxImpostors(this.players().length));
  protected readonly canStart = computed(
    () => this.loadState() === 'ready' && this.players().length >= 3,
  );
  protected readonly allCategoriesSelected = computed(() => {
    const all = this.categories();
    const selected = this.selectedCategories();
    return all.length > 0 && selected.length === all.length;
  });

  protected readonly categoriesSummary = computed(() => {
    const selected = this.selectedCategories();
    if (selected.length === 0) {
      return this.t().nhieCategoriesSummaryNone;
    }
    if (this.allCategoriesSelected()) {
      return this.t().nhieCategoriesSummaryAll;
    }
    return this.t().nhieCategoriesSummaryCount.replace(
      '{count}',
      String(selected.length),
    );
  });

  protected readonly categoryOptions = computed(() =>
    this.categories().map((id) => ({ id, label: this.categoryLabel(id) })),
  );

  protected readonly currentPlayer = computed((): (DealtPlayer & { id: string }) | null => {
    const round = this.round();
    const selected = this.selectedRevealId();
    if (!round || !selected) return null;
    const index = this.players().findIndex((p) => p.id === selected);
    if (index < 0) return null;
    const dealt = round.players[index];
    if (!dealt) return null;
    return { ...dealt, id: selected };
  });

  protected readonly starterName = computed(() => {
    const round = this.round();
    if (!round) return '';
    return round.players[round.starterIndex]?.name ?? '';
  });

  protected readonly isLastReveal = computed(() => {
    const selected = this.selectedRevealId();
    if (!selected) return false;
    const seen = this.seenRevealIds();
    const remaining = this.players().filter((p) => !seen.has(p.id));
    return remaining.length === 1 && remaining[0]?.id === selected;
  });

  protected isRevealSeen(id: string): boolean {
    return this.seenRevealIds().has(id);
  }

  protected readonly impostorNames = computed(() => {
    const round = this.round();
    if (!round) return [];
    return round.players.filter((p) => p.isImpostor).map((p) => p.name);
  });

  constructor() {
    effect((onCleanup) => {
      const locale = this.i18n.locale();
      this.loadState.set('loading');
      const sub = this.http
        .get<ImpostorWordBank>(WORD_FILES[locale])
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (data) => this.applyBank(data),
          error: () => this.loadState.set('error'),
        });
      onCleanup(() => sub.unsubscribe());
    });

    effect((onCleanup) => {
      if (this.phase() === 'setup') {
        return;
      }
      const onBeforeUnload = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = '';
      };
      window.addEventListener('beforeunload', onBeforeUnload);
      onCleanup(() => window.removeEventListener('beforeunload', onBeforeUnload));
    });

    this.destroyRef.onDestroy(() => this.inAppBack.detach());
  }

  protected categoryLabel(id: string): string {
    return this.i18n.impostorCategoryLabel(id);
  }

  protected onNameInput(value: string): void {
    this.nameDraft.set(clipGraphemes(value, PLAYER_NAME_MAX));
    if (value.trim()) this.nameTouched.set(false);
  }

  protected onNameBlur(): void {
    this.nameTouched.set(true);
  }

  protected addName(): void {
    const value = this.nameDraft().trim();
    if (!value) {
      this.nameTouched.set(true);
      return;
    }
    if (graphemeLength(value) > PLAYER_NAME_MAX) return;
    this.players.update((list) => [
      ...list,
      { id: nextSetupPlayerId(), name: value },
    ]);
    this.nameDraft.set('');
    this.nameTouched.set(false);
    this.syncImpostorSelection();
  }

  protected renamePlayer(event: { id: string; name: string }): void {
    this.players.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removePlayerById(id: string): void {
    this.players.update((list) => list.filter((p) => p.id !== id));
    this.syncImpostorSelection();
  }

  protected restorePlayer(event: SetupListRestore): void {
    this.players.update((list) => {
      if (list.some((p) => p.id === event.player.id)) return list;
      const next = [...list];
      next.splice(Math.min(event.index, next.length), 0, event.player);
      return next;
    });
    this.syncImpostorSelection();
  }

  protected reorderPlayers(event: { from: number; to: number }): void {
    this.players.update((list) => {
      const next = [...list];
      const [item] = next.splice(event.from, 1);
      next.splice(event.to, 0, item!);
      return next;
    });
  }

  protected toggleCategoriesOpen(): void {
    this.categoriesOpen.update((open) => !open);
  }

  protected closeCategories(): void {
    this.categoriesOpen.set(false);
  }

  protected toggleAllCategories(): void {
    if (this.allCategoriesSelected()) {
      this.selectedCategories.set([]);
      return;
    }
    this.selectedCategories.set([...this.categories()]);
  }

  protected toggleCategory(id: string): void {
    const current = this.selectedCategories();
    this.selectedCategories.set(
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    );
  }

  protected setImpostors(value: number): void {
    this.selectedImpostors.set(
      clampSelectedImpostors(this.players().length, value),
    );
  }

  protected setHintMode(mode: ImpostorHintMode): void {
    this.hintMode.set(mode);
  }

  protected startRound(): void {
    if (!this.canStart()) return;
    const cats = this.selectedCategories();
    const round = dealRound({
      names: this.names(),
      selectedCategories: cats.length ? cats : this.categories(),
      bank: this.bank(),
      selectedImpostors: this.selectedImpostors(),
      chaos: this.chaos(),
      hintMode: this.hintMode(),
      orderMode: 'list',
      discreet: this.discreet(),
    });
    this.round.set(round);
    this.selectedRevealId.set(null);
    this.seenRevealIds.set(new Set());
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.impostorsShown.set(false);
    this.phase.set('reveal');
    this.endConfirm.set('idle');
    this.inAppBack.push(BACK_GAME, () => this.resetToSetupKeepSettings());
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
    this.holding.set(true);
    this.hasRevealed.set(true);
  }

  protected holdEnd(): void {
    this.holding.set(false);
  }

  protected pickRevealName(id: string): void {
    if (this.seenRevealIds().has(id)) return;
    if (!this.players().some((p) => p.id === id)) return;
    this.selectedRevealId.set(id);
    this.holding.set(false);
    this.hasRevealed.set(false);
  }

  protected nextReveal(): void {
    if (!this.hasRevealed()) {
      return;
    }
    const id = this.selectedRevealId();
    if (!id) return;
    this.holding.set(false);
    this.seenRevealIds.update((seen) => new Set(seen).add(id));
    this.selectedRevealId.set(null);
    this.hasRevealed.set(false);
  }

  protected goStartGame(): void {
    if (!this.hasRevealed()) {
      return;
    }
    this.holding.set(false);
    this.phase.set('play');
  }

  protected revealImpostors(): void {
    this.impostorsShown.set(true);
    this.phase.set('revealed');
  }

  protected newRound(): void {
    this.startRound();
  }

  protected openHowTo(): void {
    this.showHowTo.set(true);
    this.inAppBack.push(BACK_HOWTO, () => this.showHowTo.set(false));
  }

  protected closeHowTo(): void {
    this.showHowTo.set(false);
    this.inAppBack.release(BACK_HOWTO);
  }

  protected beginEnd(): void {
    this.endConfirm.set('one');
    this.inAppBack.push(BACK_END, () => this.cancelEnd());
  }

  protected confirmEndStep(): void {
    if (this.endConfirm() === 'one') {
      this.endConfirm.set('two');
      return;
    }
    if (this.endConfirm() === 'two') {
      this.inAppBack.release(BACK_END);
      this.inAppBack.release(BACK_HOWTO);
      this.inAppBack.release(BACK_GAME);
      this.resetToSetupKeepSettings();
    }
  }

  protected cancelEnd(): void {
    this.endConfirm.set('idle');
    this.inAppBack.release(BACK_END);
  }

  protected resetToSetupKeepSettings(): void {
    this.round.set(null);
    this.selectedRevealId.set(null);
    this.seenRevealIds.set(new Set());
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.impostorsShown.set(false);
    this.phase.set('setup');
    this.endConfirm.set('idle');
    this.showHowTo.set(false);
  }

  @HostListener('window:mouseup')
  @HostListener('window:touchend')
  @HostListener('window:touchcancel')
  protected onGlobalRelease(): void {
    if (this.holding()) {
      this.holding.set(false);
    }
  }

  private applyBank(data: ImpostorWordBank): void {
    const cats = listCategories(data);
    const previous = this.selectedCategories();
    const next =
      previous.length === 0
        ? [...cats]
        : previous.filter((id) => cats.includes(id));
    this.bank.set(data);
    this.categories.set(cats);
    this.selectedCategories.set(next.length ? next : [...cats]);
    this.loadState.set('ready');
    this.syncImpostorSelection();
  }

  private syncImpostorSelection(): void {
    const max = maxImpostors(this.players().length);
    if (max < 1) {
      this.selectedImpostors.set(1);
      return;
    }
    this.selectedImpostors.set(
      clampSelectedImpostors(this.players().length, this.selectedImpostors()),
    );
  }

}
