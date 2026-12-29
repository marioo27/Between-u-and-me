import { HttpClient } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { I18nService, Locale } from '../../core/i18n/i18n';
import { InAppBackService } from '../../core/navigation/in-app-back';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { ROOM_UNREACHABLE, RoomService } from '../../core/room/room.service';
import type { ImpostorSetup } from '../../core/room/room.types';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import {
  GAME_ATMOSPHERE,
  type GameAtmospherePreset,
} from '../../shared/game-atmosphere/game-atmosphere.model';
import { CategoryTicketStrip } from '../../shared/category-ticket-strip/category-ticket-strip';
import {
  PlayerSetupList,
  type SetupListRestore,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  PortraitSize,
  WhoamiPortrait,
} from '../../shared/whoami-portrait/whoami-portrait';
import {
  ImpostorHintMode,
  ImpostorWordBank,
  clampSelectedImpostors,
  listCategories,
  maxImpostors,
} from '../impostor/impostor-deal';

const IMPOSTOR_FILES: Record<Locale, string> = {
  es: '/data/impostor-es.json',
  en: '/data/impostor-en.json',
};

const BACK_LEAVE = 'room-leave';

@Component({
  imports: [SiteMenu, WhoamiPortrait, GameAtmosphere, PlayerSetupList, CategoryTicketStrip],
  selector: 'app-room-shell',
  styleUrls: ['./room.css', '../../shared/whoami-portrait/whoami-seen-layout.css'],
  templateUrl: './room-shell.html',
  host: {
    '[style.--atmosphere-paper]': 'atmPaper()',
    '[style.background]': 'atmPaper()',
  },
})
export class RoomShell implements OnInit, OnDestroy {
  private readonly rooms = inject(RoomService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inAppBack = inject(InAppBackService);
  protected readonly t = this.i18n.t;

  protected readonly state = this.rooms.state;
  protected readonly error = this.rooms.error;
  protected readonly displayError = computed(() => {
    const err = this.error();
    if (!err) return null;
    if (err === ROOM_UNREACHABLE || /unreachable|Not connected/i.test(err)) {
      return this.t().roomConnectFailed;
    }
    if (err === 'Room not found' || /sala no encontrada|room not found/i.test(err)) {
      return this.t().roomNotFound;
    }
    if (/rate limited/i.test(err)) {
      return this.t().roomRateLimited;
    }
    return err;
  });
  protected readonly nameDraft = signal('');
  protected readonly nameTouched = signal(false);
  protected readonly nameNeedError = computed(
    () => this.nameTouched() && !this.nameDraft().trim(),
  );
  protected readonly draftClaim = signal<string[]>([]);
  protected readonly holding = signal(false);
  protected readonly hasRevealed = signal(false);
  protected readonly selectedRevealId = signal<string | null>(null);
  protected readonly leaveConfirm = signal<'idle' | 'one' | 'two'>('idle');
  protected readonly copyState = signal<'idle' | 'copied' | 'failed'>('idle');
  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly rerollTargetId = signal<string | null>(null);

  protected readonly categories = signal<string[]>([]);
  protected readonly selectedCategories = signal<string[]>([]);
  protected readonly selectedImpostors = signal(1);
  protected readonly categoriesOpen = signal(false);
  protected readonly chaos = signal(false);
  protected readonly hintMode = signal<ImpostorHintMode>('hint');
  protected readonly discreet = signal(false);

  protected readonly seatName = computed(() => {
    const map = new Map((this.state()?.seats ?? []).map((s) => [s.id, s.name]));
    return (id: string) => map.get(id) ?? '·';
  });

  protected readonly currentRevealSeatId = computed(() => this.selectedRevealId());

  protected readonly seenRevealIds = computed(
    () => new Set(this.state()?.impostor?.seenSeatIds ?? []),
  );

  protected readonly isLastReveal = computed(() => {
    const selected = this.selectedRevealId();
    const seats = this.state()?.seats ?? [];
    if (!selected) return false;
    const seen = this.seenRevealIds();
    const remaining = seats.filter((s) => !seen.has(s.id));
    return remaining.length === 1 && remaining[0]?.id === selected;
  });

  protected readonly hasOpenableRevealName = computed(() => {
    const yours = new Set(this.state()?.yourSeatIds ?? []);
    const seen = this.seenRevealIds();
    return (this.state()?.seats ?? []).some((s) => yours.has(s.id) && !seen.has(s.id));
  });

  protected readonly yourRevealSecrets = computed(() => {
    const secrets = this.state()?.impostor?.yourSecrets ?? {};
    return Object.entries(secrets);
  });

  protected readonly impostorNames = computed(() => {
    const st = this.state();
    const ids = st?.impostor?.impostorSeatIds ?? [];
    return ids.map((id) => this.seatName()(id));
  });

  protected readonly visibleWhoami = computed(() => {
    const chars = this.state()?.whoami?.visibleCharacters ?? {};
    return Object.entries(chars).map(([id, character]) => ({
      id,
      name: this.seatName()(id),
      character: typeof character === 'string' ? character : character.name,
      wiki: typeof character === 'string' ? undefined : character.wiki,
      image: typeof character === 'string' ? undefined : character.image,
      role: typeof character === 'string' ? undefined : character.role,
    }));
  });

  /** True when every lobby seat appears in claimedSeatIds. */
  protected readonly allSeatsClaimed = computed(() => {
    const st = this.state();
    if (!st || st.seats.length === 0) return false;
    const claimed = new Set(st.claimedSeatIds ?? []);
    return st.seats.every((s) => claimed.has(s.id));
  });

  /**
   * Mid-round reclaim: tab was discarded / device id lost and this phone
   * has no seats, so secrets/characters never arrive.
   */
  protected readonly needsReclaim = computed(() => {
    const st = this.state();
    if (!st) return false;
    if (st.game !== 'impostor' && st.game !== 'whoami') return false;
    if (st.phase !== 'playing' && st.phase !== 'revealed') return false;
    return st.yourSeatIds.length === 0 && st.seats.length > 0;
  });

  protected readonly whoamiPortraitSize = computed<PortraitSize>(() => {
    const n = this.visibleWhoami().length;
    if (n <= 1) return 'lg';
    if (n <= 4) return 'md';
    return 'sm';
  });

  protected readonly atmPreset = computed<GameAtmospherePreset>(() => {
    const g = this.state()?.game;
    if (g === 'impostor') return 'impostor';
    if (g === 'whoami') return 'whoami';
    return 'home';
  });

  protected readonly atmPaper = computed(() => {
    const base = GAME_ATMOSPHERE[this.atmPreset()];
    return surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme).paper;
  });

  protected readonly maxImp = computed(() => maxImpostors(this.state()?.seats.length ?? 0));
  protected readonly allCategoriesSelected = computed(() => {
    const all = this.categories();
    const selected = this.selectedCategories();
    return all.length > 0 && selected.length === all.length;
  });
  protected readonly categoriesSummary = computed(() => {
    const selected = this.selectedCategories();
    if (selected.length === 0) return this.t().nhieCategoriesSummaryNone;
    if (this.allCategoriesSelected()) return this.t().nhieCategoriesSummaryAll;
    return this.t().nhieCategoriesSummaryCount.replace('{count}', String(selected.length));
  });

  protected readonly categoryOptions = computed(() =>
    this.categories().map((id) => ({ id, label: this.categoryLabel(id) })),
  );

  private lastSyncedClaims = '';

  constructor() {
    effect(() => {
      const yours = [...(this.state()?.yourSeatIds ?? [])].sort().join('|');
      if (yours === this.lastSyncedClaims) return;
      this.lastSyncedClaims = yours;
      this.draftClaim.set([...(this.state()?.yourSeatIds ?? [])]);
    });

    effect(() => {
      const id = this.selectedRevealId();
      if (!id) return;
      const yours = this.state()?.yourSeatIds ?? [];
      const seen = this.state()?.impostor?.seenSeatIds ?? [];
      if (!yours.includes(id) || seen.includes(id)) {
        this.selectedRevealId.set(null);
        this.holding.set(false);
        this.hasRevealed.set(false);
      }
    });

    effect((onCleanup) => {
      if (this.state()?.game !== 'impostor') return;
      const locale = this.i18n.locale();
      const sub = this.http
        .get<ImpostorWordBank>(IMPOSTOR_FILES[locale])
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (bank) => {
            const cats = listCategories(bank);
            this.categories.set(cats);
            if (this.selectedCategories().length === 0) {
              this.selectedCategories.set([...cats]);
            }
          },
        });
      onCleanup(() => sub.unsubscribe());
    });

    effect(() => {
      const n = this.state()?.seats.length ?? 0;
      this.selectedImpostors.update((current) => clampSelectedImpostors(n, current || 1));
    });
  }

  async ngOnInit(): Promise<void> {
    const code = this.route.snapshot.paramMap.get('code') ?? '';
    try {
      if (!this.rooms.state() || this.rooms.state()?.code !== code.toUpperCase()) {
        await this.rooms.join(code);
      }
      this.draftClaim.set([...(this.rooms.state()?.yourSeatIds ?? [])]);
    } catch (err) {
      const message = err instanceof Error ? err.message : this.t().roomNotFound;
      await this.router.navigate(['/room'], {
        queryParams: { error: message },
      });
    }
  }

  ngOnDestroy(): void {
    if (this.copyTimer) clearTimeout(this.copyTimer);
    this.inAppBack.detach();
    // Leaving /room/:code (Inicio, another game, refresh) must drop presence.
    // Resume tokens stay so a refresh can rejoin the same seat.
    this.rooms.disconnect();
  }

  protected categoryLabel(id: string): string {
    const labels = this.t().impostorCategory as Record<string, string>;
    return labels[id] ?? id;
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
    } else {
      this.selectedCategories.set([...this.categories()]);
    }
  }

  protected toggleCategory(id: string): void {
    this.selectedCategories.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  protected setImpostors(value: number): void {
    this.selectedImpostors.set(
      clampSelectedImpostors(this.state()?.seats.length ?? 0, value),
    );
  }

  protected setHintMode(mode: ImpostorHintMode): void {
    this.hintMode.set(mode);
  }

  protected onNameInput(value: string): void {
    this.nameDraft.set(value);
    if (value.trim()) this.nameTouched.set(false);
  }

  protected onNameBlur(): void {
    this.nameTouched.set(true);
  }

  protected async addSeat(): Promise<void> {
    const name = this.nameDraft().trim();
    if (!name) {
      this.nameTouched.set(true);
      return;
    }
    await this.rooms.addSeat(name);
    this.nameDraft.set('');
    this.nameTouched.set(false);
  }

  protected async removeSeat(id: string): Promise<void> {
    await this.rooms.removeSeat(id);
  }

  protected async restoreSeat(event: SetupListRestore): Promise<void> {
    await this.rooms.addSeat(event.player.name);
    const seats = this.state()?.seats;
    if (!seats || seats.length < 2) return;
    const last = seats[seats.length - 1];
    if (!last) return;
    const ids = seats.map((s) => s.id).filter((id) => id !== last.id);
    ids.splice(Math.min(event.index, ids.length), 0, last.id);
    await this.rooms.reorderSeats(ids);
  }

  protected async copyCode(): Promise<void> {
    const code = this.state()?.code;
    if (!code) return;
    const copied = (await this.writeClipboard(code)) || this.copyFallback(code);
    this.copyState.set(copied ? 'copied' : 'failed');
    if (this.copyTimer) clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => this.copyState.set('idle'), 2400);
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  private copyFallback(text: string): boolean {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    return copied;
  }

  protected async renameSeat(event: { id: string; name: string }): Promise<void> {
    await this.rooms.renameSeat(event.id, event.name);
  }

  protected async reorderSeats(event: { from: number; to: number }): Promise<void> {
    const seats = this.state()?.seats;
    if (!seats) return;
    const next = [...seats];
    const [item] = next.splice(event.from, 1);
    if (!item) return;
    next.splice(event.to, 0, item);
    await this.rooms.reorderSeats(next.map((s) => s.id));
  }

  protected toggleClaim(id: string): void {
    this.draftClaim.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  protected isClaimedByYou(id: string): boolean {
    return this.draftClaim().includes(id);
  }

  protected isClaimedByOther(id: string): boolean {
    const st = this.state();
    if (!st) return false;
    if (this.draftClaim().includes(id) || st.yourSeatIds.includes(id)) {
      return false;
    }
    // During reclaim, offline owners are stealable server-side — don't lock chips.
    if (this.needsReclaim()) return false;
    return (st.claimedSeatIds ?? []).includes(id);
  }

  protected async saveClaim(): Promise<void> {
    await this.rooms.claim(this.draftClaim());
  }

  protected async startNhie(): Promise<void> {
    await this.rooms.start({ locale: this.i18n.locale() });
  }

  protected async startWhoami(): Promise<void> {
    await this.rooms.start({ locale: this.i18n.locale() });
  }

  protected async startImpostor(): Promise<void> {
    const seatCount = this.state()?.seats.length ?? 0;
    const setup: ImpostorSetup = {
      selectedCategories: [...this.selectedCategories()],
      selectedImpostors: clampSelectedImpostors(seatCount, this.selectedImpostors()),
      chaos: this.chaos(),
      hintMode: this.hintMode(),
      discreet: this.discreet(),
      locale: this.i18n.locale(),
    };
    await this.rooms.start({ impostorSetup: setup });
  }

  protected async finishClaim(): Promise<void> {
    if (!this.allSeatsClaimed()) return;
    await this.rooms.action('finishClaim');
    this.hasRevealed.set(false);
    this.selectedRevealId.set(null);
  }

  protected async nhieNext(): Promise<void> {
    await this.rooms.action('next');
  }

  protected pickRevealName(seatId: string): void {
    if (!this.canOpenRevealName(seatId)) return;
    this.selectedRevealId.set(seatId);
    this.holding.set(false);
    this.hasRevealed.set(false);
  }

  protected canOpenRevealName(seatId: string): boolean {
    if (this.seenRevealIds().has(seatId)) return false;
    return (this.state()?.yourSeatIds ?? []).includes(seatId);
  }

  protected isRevealSeen(seatId: string): boolean {
    return this.seenRevealIds().has(seatId);
  }

  protected isRevealYours(seatId: string): boolean {
    return (this.state()?.yourSeatIds ?? []).includes(seatId);
  }

  protected async nextReveal(): Promise<void> {
    const seatId = this.selectedRevealId();
    if (!seatId || !this.hasRevealed()) return;
    this.holding.set(false);
    await this.rooms.action('markSeen', { seatId });
    this.hasRevealed.set(false);
    this.selectedRevealId.set(null);
  }

  protected async goPlay(): Promise<void> {
    const seatId = this.selectedRevealId();
    if (!seatId || !this.hasRevealed()) return;
    this.holding.set(false);
    await this.rooms.action('markSeen', { seatId });
    await this.rooms.action('goPlay');
    this.hasRevealed.set(false);
    this.selectedRevealId.set(null);
  }

  protected async startAfterReveal(): Promise<void> {
    await this.rooms.action('goPlay');
  }

  protected async revealImpostors(): Promise<void> {
    await this.rooms.action('revealImpostors');
  }

  protected canRerollWhoami(seatId: string): boolean {
    const st = this.state();
    const whoami = st?.whoami;
    if (!whoami || !st) return false;
    if ((st.yourSeatIds ?? []).includes(seatId)) return false;
    if (whoami.phase !== 'play') return true;
    return !(whoami.rerollsUsed ?? []).includes(seatId);
  }

  protected canRerollSelected(): boolean {
    const id = this.rerollTargetId();
    return !!id && this.canRerollWhoami(id);
  }

  protected selectRerollTarget(seatId: string): void {
    if (!this.canRerollWhoami(seatId)) return;
    this.rerollTargetId.set(seatId);
  }

  protected async rerollSelected(): Promise<void> {
    const seatId = this.rerollTargetId();
    if (!seatId || !this.canRerollWhoami(seatId)) return;
    await this.rooms.action('rerollCharacter', { seatId });
    this.rerollTargetId.set(null);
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

  protected isYourRevealTurn(): boolean {
    const seatId = this.currentRevealSeatId();
    if (!seatId) return false;
    return (this.state()?.yourSeatIds ?? []).includes(seatId);
  }

  protected secretFor(seatId: string) {
    return this.state()?.impostor?.yourSecrets?.[seatId] ?? null;
  }

  protected beginLeave(): void {
    this.leaveConfirm.set('one');
    this.inAppBack.push(BACK_LEAVE, () => this.dismissLeave());
  }

  protected confirmLeaveStep(): void {
    if (this.leaveConfirm() === 'one') {
      this.leaveConfirm.set('two');
      return;
    }
    if (this.leaveConfirm() === 'two') {
      this.leaveConfirm.set('idle');
      // Do not history.go() here: that pop races the route change and
      // puts the player back on /room/:code after a successful leave.
      this.leaveNow();
    }
  }

  protected dismissLeave(): void {
    this.leaveConfirm.set('idle');
    this.inAppBack.release(BACK_LEAVE);
  }

  protected leaveNow(): void {
    const game = this.state()?.game;
    this.inAppBack.detach();
    this.rooms.disconnect();
    // Keep the resume token: this device still owns that seat if the same
    // tab types the code again. Clearing it would get "Invalid resume token".
    const dest =
      game === 'nhie'
        ? '/nhie'
        : game === 'impostor'
          ? '/impostor'
          : game === 'whoami'
            ? '/whoami'
            : '/';
    void this.router.navigate([dest], { replaceUrl: true });
  }
}
