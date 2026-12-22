import { Component, computed, inject, signal } from '@angular/core';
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

  /** `null` = all panels collapsed (mouse left / tap outside). */
  protected readonly accordionOpen = signal<number | null>(null);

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
