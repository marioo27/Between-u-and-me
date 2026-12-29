import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'bum-prefs';

export type ThemeMode = 'light' | 'dark';
export type ShadowMode = 'full' | 'soft' | 'off';
export type FontPreset = 'small' | 'normal' | 'large' | 'custom';
export type AccordionLayout = 'horizontal' | 'vertical';

export interface UserPrefs {
  theme: ThemeMode;
  /** Font scale percent, 85–130. */
  fontScale: number;
  shadow: ShadowMode;
  reducedMotion: boolean;
  /** Home games accordion orientation (narrow viewports always stack). */
  accordionLayout: AccordionLayout;
}

const DEFAULTS: UserPrefs = {
  theme: 'light',
  fontScale: 100,
  shadow: 'full',
  reducedMotion: false,
  accordionLayout: 'horizontal',
};

const PRESET_SCALES: Record<'small' | 'normal' | 'large', number> = {
  small: 90,
  normal: 100,
  large: 115,
};

function clampScale(n: number): number {
  return Math.min(130, Math.max(85, Math.round(n)));
}

function readStored(): UserPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      fontScale: clampScale(Number(parsed.fontScale) || DEFAULTS.fontScale),
      shadow:
        parsed.shadow === 'soft' || parsed.shadow === 'off' || parsed.shadow === 'full'
          ? parsed.shadow
          : 'full',
      reducedMotion: !!parsed.reducedMotion,
      accordionLayout: parsed.accordionLayout === 'vertical' ? 'vertical' : 'horizontal',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly prefs = signal<UserPrefs>(readStored());

  constructor() {
    this.apply(this.prefs());
  }

  fontPreset(): FontPreset {
    const scale = this.prefs().fontScale;
    if (scale === PRESET_SCALES.small) return 'small';
    if (scale === PRESET_SCALES.normal) return 'normal';
    if (scale === PRESET_SCALES.large) return 'large';
    return 'custom';
  }

  setTheme(theme: ThemeMode): void {
    this.patch({ theme });
  }

  setFontPreset(preset: 'small' | 'normal' | 'large'): void {
    this.patch({ fontScale: PRESET_SCALES[preset] });
  }

  setFontScale(scale: number): void {
    this.patch({ fontScale: clampScale(scale) });
  }

  setShadow(shadow: ShadowMode): void {
    this.patch({ shadow });
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.patch({ reducedMotion });
  }

  setAccordionLayout(accordionLayout: AccordionLayout): void {
    this.patch({ accordionLayout });
  }

  private patch(partial: Partial<UserPrefs>): void {
    const next = { ...this.prefs(), ...partial };
    this.prefs.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    this.apply(next);
    // Font scale changes need die labels re-measured.
    queueMicrotask(() => {
      window.dispatchEvent(new Event('resize'));
    });
  }

  private apply(p: UserPrefs): void {
    const root = document.documentElement;
    root.dataset['theme'] = p.theme;
    root.dataset['shadow'] = p.shadow;
    root.style.setProperty('--text-scale', `${p.fontScale / 100}`);
    if (p.reducedMotion) {
      root.dataset['reducedMotion'] = 'on';
    } else {
      delete root.dataset['reducedMotion'];
    }
    root.style.colorScheme = p.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', p.theme === 'dark' ? '#0c121a' : '#e8e4d8');
    }
  }
}
