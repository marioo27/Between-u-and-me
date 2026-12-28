import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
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
  styleUrls: ['./home.css', './home-share.css'],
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
  protected readonly shareOpen = signal(false);
  protected readonly shareState = signal<
    'idle' | 'copied' | 'failed' | 'download-failed' | 'share-unavailable'
  >('idle');

  @ViewChild('shareOpenBtn') private shareOpenBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('shareClose') private shareCloseBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('shareRail') private shareRail?: ElementRef<HTMLElement>;

  /** `null` = all panels collapsed (mouse left / tap outside). */
  protected readonly accordionOpen = signal<number | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.shareTimer) clearTimeout(this.shareTimer);
      document.body.style.overflow = '';
    });
  }

  protected openShare(): void {
    this.shareState.set('idle');
    this.shareOpen.set(true);
    document.body.style.overflow = 'hidden';
    setTimeout(() => this.shareCloseBtn?.nativeElement.focus());
  }

  protected closeShare(): void {
    if (!this.shareOpen()) return;
    this.shareOpen.set(false);
    this.shareState.set('idle');
    document.body.style.overflow = '';
    setTimeout(() => this.shareOpenBtn?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  protected onShareEscape(): void {
    this.closeShare();
  }

  protected shareMessage(): string {
    return this.t().homeShareMessage.replace('{url}', this.shareUrl);
  }

  protected whatsAppHref(): string {
    return `https://wa.me/?text=${encodeURIComponent(this.shareMessage())}`;
  }

  protected gmailHref(): string {
    const subject = encodeURIComponent(this.t().homeShareSubject);
    const body = encodeURIComponent(this.shareMessage());
    return `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`;
  }

  protected facebookHref(): string {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.shareUrl)}`;
  }

  protected xHref(): string {
    const url = encodeURIComponent(this.shareUrl);
    const text = encodeURIComponent(this.t().homeShareSubject);
    return `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
  }

  protected scrollShare(direction: -1 | 1): void {
    const rail = this.shareRail?.nativeElement;
    if (!rail) return;
    rail.scrollBy({ left: direction * 160, behavior: 'smooth' });
  }

  protected telegramHref(): string {
    const url = encodeURIComponent(this.shareUrl);
    const text = encodeURIComponent(this.t().homeShareSubject);
    return `https://t.me/share/url?url=${url}&text=${text}`;
  }

  protected emailHref(): string {
    const subject = encodeURIComponent(this.t().homeShareSubject);
    const body = encodeURIComponent(this.shareMessage());
    return `mailto:?subject=${subject}&body=${body}`;
  }

  protected async nativeShare(): Promise<void> {
    if (typeof navigator.share !== 'function') {
      this.flashShareState('share-unavailable');
      return;
    }
    try {
      await navigator.share({
        title: this.t().homeShareSubject,
        text: this.shareMessage(),
        url: this.shareUrl,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.flashShareState('share-unavailable');
    }
  }

  protected async downloadQr(): Promise<void> {
    try {
      const response = await fetch('/brand/share-qr.png');
      if (!response.ok) throw new Error('qr');
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = 'between-u-and-me-qr.png';
      link.click();
      URL.revokeObjectURL(href);
      this.shareState.set('idle');
    } catch {
      this.flashShareState('download-failed');
    }
  }

  protected async copyShare(): Promise<void> {
    const copied = (await this.writeClipboard(this.shareUrl)) || this.copyFallback(this.shareUrl);
    this.flashShareState(copied ? 'copied' : 'failed');
  }

  private flashShareState(
    state: 'copied' | 'failed' | 'download-failed' | 'share-unavailable',
  ): void {
    this.shareState.set(state);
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
