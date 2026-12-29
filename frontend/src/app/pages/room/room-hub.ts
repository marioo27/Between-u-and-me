import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { ROOM_UNREACHABLE, RoomService } from '../../core/room/room.service';
import type { GameId } from '../../core/room/room.types';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import {
  GAME_ATMOSPHERE,
  type GameAtmospherePreset,
} from '../../shared/game-atmosphere/game-atmosphere.model';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';

function parseGame(raw: string | null | undefined): GameId | null {
  if (raw === 'nhie' || raw === 'impostor' || raw === 'whoami') return raw;
  return null;
}

@Component({
  imports: [RouterLink, SiteMenu, GameAtmosphere, HomeMark],
  selector: 'app-room-hub',
  styleUrl: './room.css',
  templateUrl: './room-hub.html',
  host: {
    '[style.--atmosphere-paper]': 'atmPaper()',
    '[style.background]': 'atmPaper()',
  },
})
export class RoomHub {
  private readonly rooms = inject(RoomService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly prefs = inject(PreferencesService);
  protected readonly t = this.i18n.t;

  private readonly gameParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => parseGame(p.get('game')))),
    { initialValue: parseGame(this.route.snapshot.queryParamMap.get('game')) },
  );

  protected readonly game = computed(() => this.gameParam());
  protected readonly backLink = computed(() => {
    const g = this.game();
    if (g === 'nhie') return '/nhie';
    if (g === 'impostor') return '/impostor';
    if (g === 'whoami') return '/whoami';
    return '/';
  });
  protected readonly backLabel = computed(() => {
    const g = this.game();
    const m = this.t();
    if (g === 'nhie') return m.homeNhieTitle;
    if (g === 'impostor') return m.homeImpostorTitle;
    if (g === 'whoami') return m.homeWhoamiTitle;
    return 'Between U & Me';
  });

  protected readonly mode = signal<'choose' | 'join'>('choose');
  protected readonly joinCode = signal('');
  protected readonly codeTouched = signal(false);
  protected readonly busy = signal(false);
  protected readonly codeReady = computed(() => this.joinCode().trim().length === 6);
  protected readonly joinHint = computed(() => {
    if (this.codeReady()) return null;
    return this.codeTouched() ? this.t().roomCodeNeedSix : this.t().roomJoinNeedCode;
  });
  protected readonly error = this.rooms.error;
  protected readonly waking = this.rooms.waking;
  protected readonly wakingSlow = this.rooms.wakingSlow;
  protected readonly wakingHint = this.rooms.wakingHint;

  private lastAction: 'create' | 'join' | null = null;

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

  protected readonly showRetry = computed(() => {
    const err = this.error();
    return !!err && (err === ROOM_UNREACHABLE || /unreachable|Not connected/i.test(err));
  });

  protected readonly wakeMessage = computed(() => {
    if (!this.waking()) return null;
    return this.wakingSlow() ? this.t().roomWakingSlow : this.t().roomWaking;
  });

  protected readonly atmPreset = computed<GameAtmospherePreset>(() => {
    const g = this.game();
    if (g === 'impostor') return 'impostor';
    if (g === 'whoami') return 'whoami';
    return 'home';
  });
  protected readonly atmPaper = computed(() => {
    const base = GAME_ATMOSPHERE[this.atmPreset()];
    return surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme).paper;
  });

  constructor() {
    const fromQuery = this.route.snapshot.queryParamMap.get('error');
    if (fromQuery) {
      this.rooms.error.set(fromQuery);
    }
  }

  protected showJoin(): void {
    this.mode.set('join');
    this.codeTouched.set(false);
    this.rooms.error.set(null);
  }

  protected showChoose(): void {
    this.mode.set('choose');
    this.joinCode.set('');
    this.codeTouched.set(false);
    this.rooms.error.set(null);
  }

  protected onCodeInput(value: string, input?: HTMLInputElement): void {
    const next = value.replace(/\s+/g, '').toUpperCase().slice(0, 6);
    this.joinCode.set(next);
    // [value] skips the DOM write when the sanitized code did not change.
    if (input && input.value !== next) input.value = next;
  }

  protected onCodeBlur(): void {
    this.codeTouched.set(true);
  }

  protected async onCreate(): Promise<void> {
    const g = this.game();
    if (!g) {
      this.rooms.error.set(this.t().roomNeedGame);
      return;
    }
    this.lastAction = 'create';
    this.busy.set(true);
    try {
      const state = await this.rooms.create(g);
      await this.router.navigate(['/room', state.code]);
    } catch (err) {
      this.rooms.error.set(err instanceof Error ? err.message : 'Error');
    } finally {
      this.busy.set(false);
    }
  }

  protected async join(): Promise<void> {
    const code = this.joinCode().trim();
    if (code.length !== 6) {
      this.codeTouched.set(true);
      return;
    }
    this.lastAction = 'join';
    this.busy.set(true);
    try {
      const state = await this.rooms.join(code);
      await this.router.navigate(['/room', state.code]);
    } catch (err) {
      this.rooms.error.set(err instanceof Error ? err.message : 'Error');
    } finally {
      this.busy.set(false);
    }
  }

  protected async retryConnect(): Promise<void> {
    this.rooms.error.set(null);
    this.rooms.disconnect();
    if (this.lastAction === 'join') {
      await this.join();
      return;
    }
    await this.onCreate();
  }
}
