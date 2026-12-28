import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import { SiteMenu } from '../../shared/site-menu/site-menu';

/** Home game covers. Dedicated art under /brand/games/; portraits as placeholders until covers land. */
const GAME_ACCORDION = [
  {
    id: 'nhie',
    route: '/nhie',
    image: '/brand/games/nhie.webp',
    accent: 'cool',
  },
  {
    id: 'impostor',
    route: '/impostor',
    image: '/brand/games/impostor.webp',
    accent: 'ink',
  },
  {
    id: 'whoami',
    route: '/whoami',
    image: '/brand/games/whoami.webp',
    accent: 'warm',
  },
  {
    id: 'cantante',
    route: '/cantante',
    image: '/brand/games/cantante.webp',
    accent: 'fresh',
  },
  {
    id: 'draft',
    route: '/draft',
    image: '/brand/games/draft.webp',
    accent: 'cool',
  },
] as const;

/** Public link encoded in the share QR. */
const SHARE_URL = 'https://between-u-and-me.netlify.app/';

@Component({
  imports: [RouterLink, SiteMenu, GameAtmosphere],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
  host: {
    '[style.--atmosphere-paper]': 'atm().paper',
    '[style.--atmosphere-ink]': 'atm().ink',
    '[style.background]': 'atm().paper',
  },
})
export class Home {
  private readonly prefs = inject(PreferencesService);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);
  private shareTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.home;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly markSrc = computed(() =>
    this.prefs.prefs().theme === 'dark' ? '/brand/mark.webp' : '/brand/mark-paper.webp',
  );
  protected readonly accordionVertical = computed(
    () => this.prefs.prefs().accordionLayout === 'vertical',
  );
  protected readonly t = this.i18n.t;
  protected readonly shareUrl = SHARE_URL;
  protected readonly shareState = signal<'idle' | 'copied' | 'failed'>('idle');

  /** `null` = all panels collapsed (mouse left / tap outside). */
  protected readonly accordionOpen = signal<number | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.shareTimer) clearTimeout(this.shareTimer);
    });
  }

  protected async copyShare(): Promise<void> {
    const copied = (await this.writeClipboard(this.shareUrl)) || this.copyFallback(this.shareUrl);
    this.shareState.set(copied ? 'copied' : 'failed');
    if (this.shareTimer) clearTimeout(this.shareTimer);
    this.shareTimer = setTimeout(() => this.shareState.set('idle'), 2400);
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

  protected readonly accordionGames = computed(() => {
    const t = this.t();
    const copy: Record<(typeof GAME_ACCORDION)[number]['id'], { title: string; blurb: string; play: string }> = {
      nhie: { title: t.homeNhieTitle, blurb: t.homeNhieBlurb, play: t.homeNhiePlay },
      impostor: {
        title: t.homeImpostorTitle,
        blurb: t.homeImpostorBlurb,
        play: t.homeImpostorPlay,
      },
      whoami: { title: t.homeWhoamiTitle, blurb: t.homeWhoamiBlurb, play: t.homeWhoamiPlay },
      cantante: {
        title: t.homeCantanteTitle,
        blurb: t.homeCantanteBlurb,
        play: t.homeCantantePlay,
      },
      draft: { title: t.homeDraftTitle, blurb: t.homeDraftBlurb, play: t.homeDraftPlay },
    };
    return GAME_ACCORDION.map((g) => ({ ...g, ...copy[g.id] }));
  });

  protected openAccordion(index: number): void {
    this.accordionOpen.set(index);
  }

  protected closeAccordion(root?: HTMLElement): void {
    this.accordionOpen.set(null);
    const active = document.activeElement;
    if (root && active instanceof HTMLElement && root.contains(active)) {
      active.blur();
    }
  }

  protected toggleAccordion(index: number): void {
    this.accordionOpen.set(index);
  }

  /** Collapse when focus leaves the accordion (keyboard / screen readers). */
  protected onAccordionFocusOut(event: FocusEvent): void {
    const root = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (next && root.contains(next)) return;
    this.closeAccordion();
  }

  /** Touch / click outside the accordion collapses every panel. */
  protected onOutsidePointer(event: PointerEvent, root: HTMLElement): void {
    if (this.accordionOpen() === null) return;
    const target = event.target as Node | null;
    if (target && root.contains(target)) return;
    this.closeAccordion(root);
  }
}
