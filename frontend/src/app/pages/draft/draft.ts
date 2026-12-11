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
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import {
  PlayerSetupList,
  SetupListPlayer,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  DraftDeal,
  canRecord,
  clampBudget,
  clampSlots,
  createDeal,
  currentItem,
  freeSlots,
  recordPurchase,
  slotRows,
  spent,
} from './draft-deal';

type Phase = 'setup' | 'play' | 'summary';
type LoadState = 'loading' | 'ready' | 'error';
type ThemeMode = 'pack' | 'custom';

interface DraftTheme {
  id: string;
  title: string;
  items: string[];
}

const THEME_FILES: Record<Locale, string> = {
  es: '/data/draft-themes-es.json',
  en: '/data/draft-themes-en.json',
};

const STORAGE_KEY = 'bum-draft-v1';
const HISTORY_KEY = 'bumDraft';

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

@Component({
  imports: [RouterLink, SiteMenu, GameAtmosphere, PlayerSetupList],
  selector: 'app-draft',
  styleUrl: './draft.css',
  templateUrl: './draft.html',
  host: {
    '[style.--atmosphere-paper]': 'atm().paper',
    '[style.--atmosphere-ink]': 'atm().ink',
    '[style.background]': 'atm().paper',
  },
})
export class Draft {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.draft;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly t = this.i18n.t;

  protected readonly loadState = signal<LoadState>('loading');
  protected readonly themes = signal<DraftTheme[]>([]);
  protected readonly phase = signal<Phase>('setup');
  protected readonly showHowTo = signal(false);
  protected readonly leaveConfirm = signal(false);

  protected readonly players = signal<SetupListPlayer[]>([
    { id: nextId('p'), name: 'Jugador 1' },
    { id: nextId('p'), name: 'Jugador 2' },
  ]);
  protected readonly nameDraft = signal('');
  protected readonly themeMode = signal<ThemeMode>('pack');
  protected readonly selectedThemeId = signal<string | null>(null);
  protected readonly customItems = signal<SetupListPlayer[]>([]);
  protected readonly customDraft = signal('');
  protected readonly budget = signal(20);
  protected readonly slots = signal(5);

  protected readonly deal = signal<DraftDeal | null>(null);
  protected readonly vote = signal<'a' | 'b' | 'tie' | null>(null);
  /** Buyer for the current item (null until chosen). */
  protected readonly buyerIndex = signal<0 | 1 | null>(null);
  /** Alternates after each logged sale: whose turn to start the next pick. */
  protected readonly turnIndex = signal<0 | 1>(0);
  /** Price typed for the current sale. */
  protected readonly priceDraft = signal(0);

  /** True while play/summary pushed an extra history entry (mobile back / browser back). */
  private gameHistoryPushed = false;
  /** Skip handling the popstate we trigger ourselves when leaving in-game. */
  private ignoreNextPop = false;

  protected readonly canStart = computed(() => {
    if (this.loadState() !== 'ready') return false;
    if (this.players().length !== 2) return false;
    if (this.players().some((p) => !p.name.trim())) return false;
    const need = this.slots() * 2;
    if (this.themeMode() === 'custom') {
      return this.customItems().filter((i) => i.name.trim()).length >= need;
    }
    const theme = this.themes().find((th) => th.id === this.selectedThemeId());
    return !!theme && theme.items.length >= need;
  });

  protected readonly activeDeal = computed(() => this.deal());
  protected readonly hammerItem = computed(() => {
    const d = this.deal();
    return d ? currentItem(d) : null;
  });

  protected readonly canConfirm = computed(() => {
    const d = this.deal();
    const buyer = this.buyerIndex();
    if (!d || buyer === null) return false;
    return canRecord(d, buyer, this.priceDraft());
  });

  protected readonly selectedTheme = computed(() => {
    if (this.themeMode() !== 'pack') return null;
    const id = this.selectedThemeId();
    return this.themes().find((th) => th.id === id) ?? null;
  });

  /** A few sample items from the selected pack (for setup preview). */
  protected readonly themeExamples = computed(() => {
    const theme = this.selectedTheme();
    if (!theme) return [];
    return theme.items.slice(0, 4);
  });

  /** Max price the selected buyer can still spend. */
  protected readonly maxPrice = computed(() => {
    const d = this.deal();
    const buyer = this.buyerIndex();
    if (!d || buyer === null) return 0;
    return d.players[buyer].budget;
  });

  protected readonly turnPlayerName = computed(() => {
    const d = this.deal();
    if (!d) return '';
    return d.players[this.turnIndex()].name;
  });

  constructor() {
    this.restoreSetup();

    effect((onCleanup) => {
      const locale = this.i18n.locale();
      this.loadState.set('loading');
      const sub = this.http
        .get<DraftTheme[]>(THEME_FILES[locale])
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (data) => {
            this.themes.set(Array.isArray(data) ? data : []);
            const selected = this.selectedThemeId();
            if (!selected || !data.some((th) => th.id === selected)) {
              this.selectedThemeId.set(data[0]?.id ?? null);
            }
            this.loadState.set('ready');
            this.seedDefaultNames(locale);
          },
          error: () => this.loadState.set('error'),
        });
      onCleanup(() => sub.unsubscribe());
    });

    effect(() => {
      if (this.phase() === 'setup') {
        this.persistSetup();
      }
    });
  }

  /** Browser / gesture back: one step inside Draft, not out of the game. */
  @HostListener('window:popstate')
  protected onBrowserBack(): void {
    if (this.ignoreNextPop) {
      this.ignoreNextPop = false;
      return;
    }
    // Back while a dialog is open: just close it and keep the in-game history guard.
    if (this.showHowTo()) {
      this.showHowTo.set(false);
      this.gameHistoryPushed = false;
      if (this.phase() !== 'setup') this.pushGameHistory();
      return;
    }
    if (this.leaveConfirm()) {
      this.leaveConfirm.set(false);
      this.gameHistoryPushed = false;
      if (this.phase() !== 'setup') this.pushGameHistory();
      return;
    }
    if (this.phase() === 'summary' || this.phase() === 'play') {
      this.gameHistoryPushed = false;
      this.resetToSetup();
    }
  }

  protected freeSlotsFor(playerIndex: 0 | 1): number {
    const d = this.deal();
    if (!d) return 0;
    return freeSlots(d.players[playerIndex], d.slots);
  }

  protected spentFor(playerIndex: 0 | 1): number {
    const d = this.deal();
    if (!d) return 0;
    return spent(d.players[playerIndex], d.budgetStart);
  }

  protected rowsFor(playerIndex: 0 | 1) {
    const d = this.deal();
    if (!d) return [];
    return slotRows(d.players[playerIndex], d.slots);
  }

  protected canBuy(playerIndex: 0 | 1): boolean {
    const d = this.deal();
    if (!d) return false;
    const p = d.players[playerIndex];
    return freeSlots(p, d.slots) > 0 && p.budget >= 1;
  }

  protected onNameInput(value: string): void {
    this.nameDraft.set(value.slice(0, 20));
  }

  protected addPlayer(): void {
    const name = this.nameDraft().trim().slice(0, 20);
    if (!name || this.players().length >= 2) return;
    this.players.update((list) => [...list, { id: nextId('p'), name }]);
    this.nameDraft.set('');
  }

  protected renamePlayer(event: { id: string; name: string }): void {
    this.players.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removePlayer(id: string): void {
    this.players.update((list) => list.filter((p) => p.id !== id));
  }

  protected reorderPlayers(event: { from: number; to: number }): void {
    this.players.update((list) => {
      const next = [...list];
      const [item] = next.splice(event.from, 1);
      next.splice(event.to, 0, item!);
      return next;
    });
  }

  protected onThemeSelect(value: string): void {
    if (value === '__custom__') {
      this.themeMode.set('custom');
      return;
    }
    this.themeMode.set('pack');
    this.selectedThemeId.set(value);
  }

  protected themeSelectValue(): string {
    return this.themeMode() === 'custom' ? '__custom__' : (this.selectedThemeId() ?? '');
  }

  protected onCustomDraft(value: string): void {
    this.customDraft.set(value.slice(0, 40));
  }

  protected addCustomItem(): void {
    const name = this.customDraft().trim().slice(0, 40);
    if (!name) return;
    this.customItems.update((list) => [...list, { id: nextId('i'), name }]);
    this.customDraft.set('');
  }

  protected renameCustom(event: { id: string; name: string }): void {
    this.customItems.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removeCustom(id: string): void {
    this.customItems.update((list) => list.filter((p) => p.id !== id));
  }

  protected reorderCustom(event: { from: number; to: number }): void {
    this.customItems.update((list) => {
      const next = [...list];
      const [item] = next.splice(event.from, 1);
      next.splice(event.to, 0, item!);
      return next;
    });
  }

  protected setBudget(value: number): void {
    this.budget.set(clampBudget(value));
  }

  protected setSlots(value: number): void {
    this.slots.set(clampSlots(value));
  }

  protected openHowTo(): void {
    this.showHowTo.set(true);
  }

  protected closeHowTo(): void {
    this.showHowTo.set(false);
  }

  protected start(): void {
    if (!this.canStart()) return;
    const [a, b] = this.players();
    if (!a || !b) return;
    const items =
      this.themeMode() === 'custom'
        ? this.customItems()
            .map((i) => i.name.trim())
            .filter(Boolean)
        : (this.themes().find((th) => th.id === this.selectedThemeId())?.items ?? []);
    try {
      const next = createDeal({
        players: [
          { id: a.id, name: a.name.trim() },
          { id: b.id, name: b.name.trim() },
        ],
        items,
        budget: this.budget(),
        slots: this.slots(),
      });
      this.deal.set(next);
      this.vote.set(null);
      this.turnIndex.set(0);
      this.beginSaleTurn(next, 0);
      this.phase.set('play');
      this.pushGameHistory();
      this.persistSetup();
    } catch {
      /* canStart should prevent */
    }
  }

  protected selectBuyer(index: 0 | 1): void {
    if (!this.canBuy(index)) return;
    this.buyerIndex.set(index);
    this.clampPriceToBuyer(index);
  }

  protected onPriceInput(value: string): void {
    const n = Number.parseInt(value, 10);
    const raw = Number.isFinite(n) ? n : 1;
    this.priceDraft.set(this.clampPrice(raw));
  }

  protected bumpPrice(delta: number): void {
    this.priceDraft.update((p) => this.clampPrice(p + delta));
  }

  protected confirmSale(): void {
    const d = this.deal();
    const buyer = this.buyerIndex();
    if (!d || buyer === null || !this.canConfirm()) return;
    const next = recordPurchase(d, buyer, this.priceDraft());
    const following: 0 | 1 = buyer === 0 ? 1 : 0;
    this.applyDeal(next, following);
  }

  protected castVote(choice: 'a' | 'b' | 'tie'): void {
    this.vote.set(choice);
  }

  protected playAgain(): void {
    this.popGameHistoryThen(() => this.resetToSetup());
  }

  protected beginLeave(): void {
    if (this.phase() === 'setup') return;
    this.leaveConfirm.set(true);
  }

  protected cancelLeave(): void {
    this.leaveConfirm.set(false);
  }

  protected confirmLeave(): void {
    this.leaveConfirm.set(false);
    this.popGameHistoryThen(() => this.resetToSetup());
  }

  private resetToSetup(): void {
    this.deal.set(null);
    this.vote.set(null);
    this.resetSaleForm();
    this.phase.set('setup');
    this.leaveConfirm.set(false);
    this.showHowTo.set(false);
  }

  private pushGameHistory(): void {
    if (this.gameHistoryPushed) return;
    history.pushState({ [HISTORY_KEY]: 'play' }, '');
    this.gameHistoryPushed = true;
  }

  /** Drop the in-game history entry (if any), then run `then`. */
  private popGameHistoryThen(then: () => void): void {
    if (!this.gameHistoryPushed) {
      then();
      return;
    }
    this.ignoreNextPop = true;
    this.gameHistoryPushed = false;
    then();
    history.back();
  }

  private resetSaleForm(): void {
    this.buyerIndex.set(null);
    this.priceDraft.set(0);
  }

  private clampPrice(value: number): number {
    const cap = this.maxPrice();
    if (cap < 1) return 0;
    return Math.min(cap, Math.max(1, Math.round(value)));
  }

  private clampPriceToBuyer(playerIndex: 0 | 1): void {
    const d = this.deal();
    if (!d) return;
    const cap = d.players[playerIndex].budget;
    if (cap < 1) {
      this.priceDraft.set(0);
      return;
    }
    this.priceDraft.update((p) => Math.min(cap, Math.max(1, p || 1)));
  }

  /** Prefill buyer for this turn; fall back to the other if they cannot buy. */
  private beginSaleTurn(deal: DraftDeal, preferred: 0 | 1): void {
    const a = preferred;
    const b: 0 | 1 = preferred === 0 ? 1 : 0;
    const pick = (index: 0 | 1): boolean => {
      const p = deal.players[index];
      if (freeSlots(p, deal.slots) <= 0 || p.budget < 1) return false;
      this.turnIndex.set(index);
      this.buyerIndex.set(index);
      this.priceDraft.set(1);
      return true;
    };
    if (pick(a) || pick(b)) return;
    this.buyerIndex.set(null);
    this.priceDraft.set(0);
  }

  private applyDeal(next: DraftDeal, nextTurn: 0 | 1): void {
    this.deal.set(next);
    if (next.phase === 'done') {
      this.resetSaleForm();
      this.phase.set('summary');
      return;
    }
    this.beginSaleTurn(next, nextTurn);
  }

  private seedDefaultNames(locale: Locale): void {
    const list = this.players();
    if (list.length !== 2) return;
    const defaults =
      locale === 'es'
        ? ['Jugador 1', 'Jugador 2']
        : ['Player 1', 'Player 2'];
    const isDefault =
      (list[0]!.name === 'Jugador 1' || list[0]!.name === 'Player 1') &&
      (list[1]!.name === 'Jugador 2' || list[1]!.name === 'Player 2');
    if (!isDefault) return;
    this.players.set([
      { id: list[0]!.id, name: defaults[0]! },
      { id: list[1]!.id, name: defaults[1]! },
    ]);
  }

  private persistSetup(): void {
    try {
      const payload = {
        players: this.players(),
        themeMode: this.themeMode(),
        selectedThemeId: this.selectedThemeId(),
        customItems: this.customItems(),
        budget: this.budget(),
        slots: this.slots(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota */
    }
  }

  private restoreSetup(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as {
        players?: SetupListPlayer[];
        themeMode?: ThemeMode;
        selectedThemeId?: string | null;
        customItems?: SetupListPlayer[];
        budget?: number;
        slots?: number;
      };
      if (Array.isArray(data.players) && data.players.length > 0) {
        this.players.set(
          data.players.slice(0, 2).map((p) => ({
            id: String(p.id || nextId('p')),
            name: String(p.name || '').slice(0, 20),
          })),
        );
      }
      if (data.themeMode === 'pack' || data.themeMode === 'custom') {
        this.themeMode.set(data.themeMode);
      }
      if (typeof data.selectedThemeId === 'string' || data.selectedThemeId === null) {
        this.selectedThemeId.set(data.selectedThemeId);
      }
      if (Array.isArray(data.customItems)) {
        this.customItems.set(
          data.customItems.map((p) => ({
            id: String(p.id || nextId('i')),
            name: String(p.name || '').slice(0, 40),
          })),
        );
      }
      if (typeof data.budget === 'number') this.budget.set(clampBudget(data.budget));
      if (typeof data.slots === 'number') this.slots.set(clampSlots(data.slots));
    } catch {
      /* ignore bad storage */
    }
  }
}
