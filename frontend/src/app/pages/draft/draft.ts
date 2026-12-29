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
import {
  PlayerSetupList,
  SetupListPlayer,
  type SetupListRestore,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  DRAFT_MAX_PLAYERS,
  DRAFT_MIN_PLAYERS,
  DraftDeal,
  canRecord,
  clampBudget,
  clampSlots,
  createDeal,
  currentItem,
  freeSlots,
  itemsNeeded,
  nextTurnIndex,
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
const BACK_GAME = 'draft-game';
const BACK_HOWTO = 'draft-howto';
const BACK_LEAVE = 'draft-leave';

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

@Component({
  imports: [SiteMenu, GameAtmosphere, PlayerSetupList, HomeMark],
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
  private readonly inAppBack = inject(InAppBackService);

  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.draft;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly t = this.i18n.t;
  protected readonly maxPlayers = DRAFT_MAX_PLAYERS;
  protected readonly minPlayers = DRAFT_MIN_PLAYERS;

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
  protected readonly nameTouched = signal(false);
  protected readonly nameNeedError = computed(
    () => this.nameTouched() && !this.nameDraft().trim(),
  );
  protected readonly itemTouched = signal(false);
  protected readonly itemNeedError = computed(
    () => this.itemTouched() && !this.customDraft().trim(),
  );
  protected readonly themeMode = signal<ThemeMode>('pack');
  protected readonly selectedThemeId = signal<string | null>(null);
  protected readonly customDraft = signal('');
  protected readonly customItems = signal<SetupListPlayer[]>([]);
  protected readonly budget = signal(20);
  protected readonly slots = signal(5);

  protected readonly deal = signal<DraftDeal | null>(null);
  /** Buyer for the current item (null until chosen). */
  protected readonly buyerIndex = signal<number | null>(null);
  /** Rotates after each logged sale: whose turn to start the next pick. */
  protected readonly turnIndex = signal(0);
  /** Price typed for the current sale. */
  protected readonly priceDraft = signal(0);

  protected readonly itemsNeededCount = computed(() =>
    itemsNeeded(this.slots(), this.players().length),
  );

  protected readonly canStart = computed(() => {
    if (this.loadState() !== 'ready') return false;
    const n = this.players().length;
    if (n < DRAFT_MIN_PLAYERS || n > DRAFT_MAX_PLAYERS) return false;
    if (this.players().some((p) => !p.name.trim())) return false;
    const need = this.itemsNeededCount();
    if (this.themeMode() === 'custom') {
      return this.customItems().filter((i) => i.name.trim()).length >= need;
    }
    const theme = this.themes().find((th) => th.id === this.selectedThemeId());
    return !!theme && theme.items.length >= need;
  });

  protected readonly packShortageLabel = computed(() => {
    if (this.themeMode() !== 'pack') return null;
    if (this.players().length < DRAFT_MIN_PLAYERS) return null;
    const theme = this.themes().find((th) => th.id === this.selectedThemeId());
    const need = this.itemsNeededCount();
    if (!theme || theme.items.length >= need) return null;
    return this.t()
      .draftPackNeed.replace('{players}', String(this.players().length))
      .replace('{slots}', String(this.slots()))
      .replace('{count}', String(need));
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

  protected readonly minusDisabled = computed(
    () => this.priceDraft() <= 1 || this.maxPrice() < 1,
  );
  protected readonly plusDisabled = computed(
    () => this.buyerIndex() === null || this.priceDraft() >= this.maxPrice(),
  );

  protected readonly saleHint = computed(() => {
    const m = this.t();
    if (this.buyerIndex() === null) return m.draftNeedBuyer;
    if (this.maxPrice() < 1) return m.draftBuyerBlocked;
    if (this.priceDraft() < 1) return m.draftPriceMin;
    if (this.priceDraft() > this.maxPrice()) {
      return m.draftPriceMax.replace('{max}', '' + this.maxPrice());
    }
    if (!this.canConfirm()) return m.draftBuyerBlocked;
    return null;
  });

  protected readonly minusHint = computed(() => {
    if (!this.minusDisabled()) return null;
    if (this.buyerIndex() === null) return this.t().draftNeedBuyer;
    if (this.maxPrice() < 1) return this.t().draftBuyerBlocked;
    return this.t().draftPriceMin;
  });

  protected readonly plusHint = computed(() => {
    if (!this.plusDisabled()) return null;
    if (this.buyerIndex() === null) return this.t().draftNeedBuyer;
    if (this.maxPrice() < 1) return this.t().draftBuyerBlocked;
    return this.t().draftPriceMax.replace('{max}', '' + this.maxPrice());
  });

  protected readonly selectedTheme = computed(() => {
    if (this.themeMode() !== 'pack') return null;
    const id = this.selectedThemeId();
    return this.themes().find((th) => th.id === id) ?? null;
  });

  /** Theme title shown during play and summary. */
  protected readonly playThemeTitle = computed(() => {
    if (this.themeMode() === 'custom') return this.t().draftOwnList;
    return this.selectedTheme()?.title ?? '';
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
    return d.players[buyer]?.budget ?? 0;
  });

  protected readonly turnPlayerName = computed(() => {
    const d = this.deal();
    if (!d) return '';
    return d.players[this.turnIndex()]?.name ?? '';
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

    this.destroyRef.onDestroy(() => this.inAppBack.detach());
  }

  protected freeSlotsFor(playerIndex: number): number {
    const d = this.deal();
    if (!d) return 0;
    const p = d.players[playerIndex];
    return p ? freeSlots(p, d.slots) : 0;
  }

  protected spentFor(playerIndex: number): number {
    const d = this.deal();
    if (!d) return 0;
    const p = d.players[playerIndex];
    return p ? spent(p, d.budgetStart) : 0;
  }

  protected rowsFor(playerIndex: number) {
    const d = this.deal();
    if (!d) return [];
    const p = d.players[playerIndex];
    return p ? slotRows(p, d.slots) : [];
  }

  protected canBuy(playerIndex: number): boolean {
    const d = this.deal();
    if (!d) return false;
    const p = d.players[playerIndex];
    return !!p && freeSlots(p, d.slots) > 0 && p.budget >= 1;
  }

  protected onNameInput(value: string): void {
    this.nameDraft.set(value.slice(0, 20));
    if (value.trim()) this.nameTouched.set(false);
  }

  protected onNameBlur(): void {
    this.nameTouched.set(true);
  }

  protected addPlayer(): void {
    const name = this.nameDraft().trim().slice(0, 20);
    if (!name) {
      this.nameTouched.set(true);
      return;
    }
    if (this.players().length >= DRAFT_MAX_PLAYERS) return;
    this.players.update((list) => [...list, { id: nextId('p'), name }]);
    this.nameDraft.set('');
    this.nameTouched.set(false);
  }

  protected renamePlayer(event: { id: string; name: string }): void {
    this.players.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removePlayer(id: string): void {
    this.players.update((list) => list.filter((p) => p.id !== id));
  }

  protected restorePlayer(event: SetupListRestore): void {
    this.players.update((list) => {
      if (list.some((p) => p.id === event.player.id)) return list;
      if (list.length >= DRAFT_MAX_PLAYERS) return list;
      const next = [...list];
      next.splice(Math.min(event.index, next.length), 0, event.player);
      return next;
    });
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
    if (value.trim()) this.itemTouched.set(false);
  }

  protected onCustomBlur(): void {
    this.itemTouched.set(true);
  }

  protected addCustomItem(): void {
    const name = this.customDraft().trim().slice(0, 40);
    if (!name) {
      this.itemTouched.set(true);
      return;
    }
    this.customItems.update((list) => [...list, { id: nextId('i'), name }]);
    this.customDraft.set('');
    this.itemTouched.set(false);
  }

  protected renameCustom(event: { id: string; name: string }): void {
    this.customItems.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removeCustom(id: string): void {
    this.customItems.update((list) => list.filter((p) => p.id !== id));
  }

  protected restoreCustom(event: SetupListRestore): void {
    this.customItems.update((list) => {
      if (list.some((p) => p.id === event.player.id)) return list;
      const next = [...list];
      next.splice(Math.min(event.index, next.length), 0, event.player);
      return next;
    });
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
    this.inAppBack.push(BACK_HOWTO, () => this.showHowTo.set(false));
  }

  protected closeHowTo(): void {
    this.showHowTo.set(false);
    this.inAppBack.release(BACK_HOWTO);
  }

  protected start(): void {
    if (!this.canStart()) return;
    const roster = this.players()
      .map((p) => ({ id: p.id, name: p.name.trim() }))
      .filter((p) => p.name.length > 0);
    if (roster.length < DRAFT_MIN_PLAYERS) return;
    const items =
      this.themeMode() === 'custom'
        ? this.customItems()
            .map((i) => i.name.trim())
            .filter(Boolean)
        : (this.themes().find((th) => th.id === this.selectedThemeId())?.items ?? []);
    try {
      const next = createDeal({
        players: roster,
        items,
        budget: this.budget(),
        slots: this.slots(),
      });
      this.deal.set(next);
      this.turnIndex.set(0);
      this.beginSaleTurn(next, 0);
      this.phase.set('play');
      this.inAppBack.push(BACK_GAME, () => this.resetToSetup());
      this.persistSetup();
    } catch {
      /* canStart should prevent */
    }
  }

  protected selectBuyer(index: number): void {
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
    const following = nextTurnIndex(d.players.length, buyer);
    this.applyDeal(next, following);
  }

  protected playAgain(): void {
    this.inAppBack.release(BACK_LEAVE);
    this.inAppBack.release(BACK_HOWTO);
    this.inAppBack.release(BACK_GAME);
    this.resetToSetup();
  }

  protected beginLeave(): void {
    if (this.phase() === 'setup') return;
    this.leaveConfirm.set(true);
    this.inAppBack.push(BACK_LEAVE, () => this.leaveConfirm.set(false));
  }

  protected cancelLeave(): void {
    this.leaveConfirm.set(false);
    this.inAppBack.release(BACK_LEAVE);
  }

  protected confirmLeave(): void {
    this.leaveConfirm.set(false);
    this.inAppBack.release(BACK_LEAVE);
    this.inAppBack.release(BACK_HOWTO);
    this.inAppBack.release(BACK_GAME);
    this.resetToSetup();
  }

  private resetToSetup(): void {
    this.deal.set(null);
    this.resetSaleForm();
    this.phase.set('setup');
    this.leaveConfirm.set(false);
    this.showHowTo.set(false);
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

  private clampPriceToBuyer(playerIndex: number): void {
    const d = this.deal();
    if (!d) return;
    const cap = d.players[playerIndex]?.budget ?? 0;
    if (cap < 1) {
      this.priceDraft.set(0);
      return;
    }
    this.priceDraft.update((p) => Math.min(cap, Math.max(1, p || 1)));
  }

  /** Prefill buyer for this turn; walk the circle until someone can buy. */
  private beginSaleTurn(deal: DraftDeal, preferred: number): void {
    const n = deal.players.length;
    if (n === 0) {
      this.buyerIndex.set(null);
      this.priceDraft.set(0);
      return;
    }
    const start = ((preferred % n) + n) % n;
    for (let step = 0; step < n; step += 1) {
      const index = (start + step) % n;
      const p = deal.players[index]!;
      if (freeSlots(p, deal.slots) <= 0 || p.budget < 1) continue;
      this.turnIndex.set(index);
      this.buyerIndex.set(index);
      this.priceDraft.set(1);
      return;
    }
    this.buyerIndex.set(null);
    this.priceDraft.set(0);
  }

  private applyDeal(next: DraftDeal, nextTurn: number): void {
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
    if (list.length < DRAFT_MIN_PLAYERS) return;
    const label = locale === 'es' ? 'Jugador' : 'Player';
    const isDefault = list.every((p, i) => {
      const es = `Jugador ${i + 1}`;
      const en = `Player ${i + 1}`;
      return p.name === es || p.name === en;
    });
    if (!isDefault) return;
    this.players.set(
      list.map((p, i) => ({ id: p.id, name: `${label} ${i + 1}` })),
    );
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
        const restored = data.players.slice(0, DRAFT_MAX_PLAYERS).map((p) => ({
          id: String(p.id || nextId('p')),
          name: String(p.name || '').slice(0, 20),
        }));
        if (restored.length > 0) {
          this.players.set(restored);
        }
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
