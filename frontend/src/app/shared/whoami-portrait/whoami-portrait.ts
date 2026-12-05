import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { WhoamiPortraitService } from '../../core/whoami/whoami-portrait';

export type PortraitSize = 'lg' | 'md' | 'sm';

@Component({
  selector: 'app-whoami-portrait',
  styleUrl: './whoami-portrait.css',
  templateUrl: './whoami-portrait.html',
  host: {
    '[class.portrait-host--lg]': 'size() === "lg"',
    '[class.portrait-host--md]': 'size() === "md"',
    '[class.portrait-host--sm]': 'size() === "sm"',
  },
})
export class WhoamiPortrait {
  private readonly portraits = inject(WhoamiPortraitService);

  readonly name = input.required<string>();
  readonly wiki = input<string | undefined>('');
  readonly image = input<string | undefined>('');
  /** Single word under the name for real people (cantante, actor…). */
  readonly role = input<string | undefined>('');
  readonly size = input<PortraitSize>('md');

  /** Baked URL failed → try Wikipedia; wiki also failed → letter fallback. */
  private readonly bakedBroken = signal(false);
  private readonly wikiBroken = signal(false);

  constructor() {
    effect(() => {
      this.name();
      this.wiki();
      this.image();
      this.bakedBroken.set(false);
      this.wikiBroken.set(false);
    });
  }

  protected readonly src = computed(() => {
    const baked = (this.image() ?? '').trim();
    if (baked && !this.bakedBroken()) return baked;
    return this.portraits.urlFor(this.wiki());
  });

  protected readonly showFallback = computed(() => {
    const baked = (this.image() ?? '').trim();
    const wikiKey = (this.wiki() ?? '').trim();
    if (baked && !this.bakedBroken()) return false;
    if (!wikiKey) return true;
    if (this.wikiBroken()) return true;
    const map = this.portraits.urls();
    return wikiKey in map && !map[wikiKey];
  });

  protected onImgError(): void {
    const baked = (this.image() ?? '').trim();
    if (baked && !this.bakedBroken()) {
      this.bakedBroken.set(true);
      this.portraits.resolve(this.wiki());
      return;
    }
    this.wikiBroken.set(true);
  }
}
