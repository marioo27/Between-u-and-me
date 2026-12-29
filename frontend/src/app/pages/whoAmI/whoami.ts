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
import { RouterLink } from '@angular/router';
import { I18nService, Locale } from '../../core/i18n/i18n';
import { InAppBackService } from '../../core/navigation/in-app-back';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import type { WhoamiCharacter } from '../../core/whoami/whoami-portrait';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import { HomeMark } from '../../shared/home-mark/home-mark';
import {
  PlayerSetupList,
  type SetupListRestore,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  PortraitSize,
  WhoamiPortrait,
} from '../../shared/whoami-portrait/whoami-portrait';

type LoadState = 'loading' | 'ready' | 'error';
type Phase = 'setup' | 'memorize' | 'play';
type SetupPlayer = { id: string; name: string };
type CancelConfirm = 'idle' | 'one' | 'two';

let seq = 0;
function nextId(): string {
  seq += 1;
  return `w-${seq}`;
}

const FILES: Record<Locale, string> = {
  es: '/data/whoami-es.json',
  en: '/data/whoami-en.json',
};

const BACK_GAME = 'whoami-game';
const BACK_HOWTO = 'whoami-howto';
const BACK_CANCEL = 'whoami-cancel';

@Component({
  imports: [RouterLink, SiteMenu, WhoamiPortrait, GameAtmosphere, PlayerSetupList, HomeMark],
  selector: 'app-whoami',
  styleUrls: ['./whoami.css', '../../shared/whoami-portrait/whoami-seen-layout.css'],
  templateUrl: './whoami.html',
  host: {
    '[style.--atmosphere-paper]': 'atm().paper',
    '[style.--atmosphere-ink]': 'atm().ink',
    '[style.background]': 'atm().paper',
  },
})
export class WhoAmI {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inAppBack = inject(InAppBackService);

  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.whoami;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly t = this.i18n.t;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly bank = signal<WhoamiCharacter[]>([]);
  protected readonly players = signal<SetupPlayer[]>([]);
  protected readonly nameDraft = signal('');
  protected readonly nameTouched = signal(false);
  protected readonly nameNeedError = computed(
    () => this.nameTouched() && !this.nameDraft().trim(),
  );
  protected readonly phase = signal<Phase>('setup');
  protected readonly characters = signal<Record<string, WhoamiCharacter>>({});
  protected readonly selectedMemorizeId = signal<string | null>(null);
  protected readonly seenMemorizeIds = signal<ReadonlySet<string>>(new Set());
  protected readonly holding = signal(false);
  protected readonly hasRevealed = signal(false);
  protected readonly showHowTo = signal(false);
  protected readonly cancelConfirm = signal<CancelConfirm>('idle');
  /** Seat ids that already used their play-phase character reroll. */
  protected readonly rerollsUsed = signal<Set<string>>(new Set());
  /** Characters a previous viewer already saw. Later viewers cannot change them. */
  protected readonly lockedSeenIds = signal<ReadonlySet<string>>(new Set());
  /** Player selected for «Cambiar» (outside the hold card). */
  protected readonly rerollTargetId = signal<string | null>(null);

  protected readonly canStart = computed(
    () => this.loadState() === 'ready' && this.players().length >= 2,
  );

  protected readonly currentMemorize = computed(() => {
    const list = this.players();
    const selected = this.selectedMemorizeId();
    const viewer = list.find((p) => p.id === selected);
    if (!viewer) return null;
    const others = list
      .filter((p) => p.id !== viewer.id)
      .map((p) => {
        const ch = this.characters()[p.id];
        return {
          id: p.id,
          name: p.name,
          character: ch?.name ?? '·',
          wiki: ch?.wiki,
          image: ch?.image,
          role: ch?.role,
        };
      });
    return { viewer: viewer.name, others };
  });

  protected readonly isLastMemorize = computed(() => {
    const selected = this.selectedMemorizeId();
    if (!selected) return false;
    const seen = this.seenMemorizeIds();
    const remaining = this.players().filter((p) => !seen.has(p.id));
    return remaining.length === 1 && remaining[0]?.id === selected;
  });

  protected isMemorizeSeen(id: string): boolean {
    return this.seenMemorizeIds().has(id);
  }

  protected isCharacterLocked(id: string): boolean {
    return this.phase() === 'memorize' && this.lockedSeenIds().has(id);
  }

  protected readonly portraitSize = computed<PortraitSize>(() => {
    const n = this.currentMemorize()?.others.length ?? 1;
    if (n <= 1) return 'lg';
    if (n <= 4) return 'md';
    return 'sm';
  });

  constructor() {
    effect((onCleanup) => {
      const locale = this.i18n.locale();
      this.loadState.set('loading');
      const sub = this.http
        .get<WhoamiCharacter[]>(FILES[locale])
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (data) => {
            this.bank.set(data);
            this.loadState.set('ready');
          },
          error: () => this.loadState.set('error'),
        });
      onCleanup(() => sub.unsubscribe());
    });

    this.destroyRef.onDestroy(() => this.inAppBack.detach());
  }

  protected onNameInput(value: string): void {
    this.nameDraft.set(value);
    if (value.trim()) this.nameTouched.set(false);
  }

  protected onNameBlur(): void {
    this.nameTouched.set(true);
  }

  protected addName(): void {
    const value = this.nameDraft().trim().slice(0, 20);
    if (!value) {
      this.nameTouched.set(true);
      return;
    }
    this.players.update((list) => [...list, { id: nextId(), name: value }]);
    this.nameDraft.set('');
    this.nameTouched.set(false);
  }

  protected renamePlayer(event: { id: string; name: string }): void {
    this.players.update((list) =>
      list.map((p) => (p.id === event.id ? { ...p, name: event.name } : p)),
    );
  }

  protected removePlayerById(id: string): void {
    this.players.update((list) => list.filter((p) => p.id !== id));
  }

  protected restorePlayer(event: SetupListRestore): void {
    this.players.update((list) => {
      if (list.some((p) => p.id === event.player.id)) return list;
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

  protected start(): void {
    if (!this.canStart()) return;
    const bank = [...this.bank()].sort(() => Math.random() - 0.5);
    const chars: Record<string, WhoamiCharacter> = {};
    this.players().forEach((p, i) => {
      chars[p.id] = bank[i % bank.length]!;
    });
    this.characters.set(chars);
    this.rerollsUsed.set(new Set());
    this.lockedSeenIds.set(new Set());
    this.rerollTargetId.set(null);
    this.selectedMemorizeId.set(null);
    this.seenMemorizeIds.set(new Set());
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.phase.set('memorize');
    this.inAppBack.push(BACK_GAME, () => this.backSetup());
  }

  protected canReroll(playerId: string): boolean {
    if (this.phase() === 'memorize') return !this.lockedSeenIds().has(playerId);
    if (this.phase() !== 'play') return false;
    return !this.rerollsUsed().has(playerId);
  }

  protected canRerollSelected(): boolean {
    const id = this.rerollTargetId();
    return !!id && this.canReroll(id);
  }

  protected selectRerollTarget(playerId: string): void {
    if (!this.canReroll(playerId)) return;
    this.rerollTargetId.set(playerId);
  }

  protected rerollSelected(): void {
    const playerId = this.rerollTargetId();
    if (!playerId || !this.canReroll(playerId)) return;
    const current = this.characters();
    if (!current[playerId]) return;
    const taken = new Set(Object.values(current).map((c) => c.name));
    const pool = this.bank().filter((entry) => !taken.has(entry.name));
    if (pool.length === 0) return;
    const next = pool[Math.floor(Math.random() * pool.length)]!;
    this.characters.update((map) => ({ ...map, [playerId]: next }));
    if (this.phase() === 'play') {
      this.rerollsUsed.update((set) => new Set(set).add(playerId));
      this.rerollTargetId.set(null);
    }
  }

  protected pickMemorizeName(id: string): void {
    if (this.seenMemorizeIds().has(id)) return;
    if (!this.players().some((p) => p.id === id)) return;
    this.selectedMemorizeId.set(id);
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.rerollTargetId.set(null);
  }

  protected nextMemorize(): void {
    if (!this.hasRevealed()) return;
    const id = this.selectedMemorizeId();
    if (!id) return;
    this.lockSeenCharacters(id);
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.seenMemorizeIds.update((seen) => new Set(seen).add(id));
    this.selectedMemorizeId.set(null);
    this.rerollTargetId.set(null);
  }

  protected startPlay(): void {
    if (!this.hasRevealed()) return;
    const id = this.selectedMemorizeId();
    if (id) this.lockSeenCharacters(id);
    this.holding.set(false);
    this.phase.set('play');
    this.rerollTargetId.set(null);
  }

  /** After this viewer passes, everyone they saw stays fixed for later viewers. */
  private lockSeenCharacters(viewerId: string): void {
    this.lockedSeenIds.update((locked) => {
      const next = new Set(locked);
      for (const player of this.players()) {
        if (player.id !== viewerId) next.add(player.id);
      }
      return next;
    });
  }

  protected holdStart(event: Event): void {
    event.preventDefault();
    this.holding.set(true);
    this.hasRevealed.set(true);
  }

  protected holdEnd(): void {
    this.holding.set(false);
  }

  protected openHowTo(): void {
    this.showHowTo.set(true);
    this.inAppBack.push(BACK_HOWTO, () => this.showHowTo.set(false));
  }

  protected closeHowTo(): void {
    this.showHowTo.set(false);
    this.inAppBack.release(BACK_HOWTO);
  }

  protected beginCancel(): void {
    this.cancelConfirm.set('one');
    this.inAppBack.push(BACK_CANCEL, () => this.dismissCancel());
  }

  protected confirmCancelStep(): void {
    if (this.cancelConfirm() === 'one') {
      this.cancelConfirm.set('two');
      return;
    }
    if (this.cancelConfirm() === 'two') {
      this.inAppBack.release(BACK_CANCEL);
      this.inAppBack.release(BACK_HOWTO);
      this.inAppBack.release(BACK_GAME);
      this.backSetup();
    }
  }

  protected dismissCancel(): void {
    this.cancelConfirm.set('idle');
    this.inAppBack.release(BACK_CANCEL);
  }

  protected backSetup(): void {
    this.phase.set('setup');
    this.selectedMemorizeId.set(null);
    this.seenMemorizeIds.set(new Set());
    this.lockedSeenIds.set(new Set());
    this.holding.set(false);
    this.hasRevealed.set(false);
    this.rerollTargetId.set(null);
    this.cancelConfirm.set('idle');
    this.showHowTo.set(false);
  }
}
