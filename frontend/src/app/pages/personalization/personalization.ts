import { Component, computed, inject } from '@angular/core';
import { Location } from '@angular/common';
import { I18nService, type Locale } from '../../core/i18n/i18n';
import { PreferencesService } from '../../core/preferences/preferences';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';

@Component({
  imports: [SiteMenu, HomeMark],
  selector: 'app-personalization',
  styleUrl: './personalization.css',
  templateUrl: './personalization.html',
})
export class Personalization {
  private readonly i18n = inject(I18nService);
  private readonly prefsSvc = inject(PreferencesService);
  private readonly location = inject(Location);
  protected readonly t = this.i18n.t;
  protected readonly langHeading = this.i18n.langHeading;
  protected readonly locale = this.i18n.locale;
  protected readonly prefs = this.prefsSvc.prefs;
  protected readonly fontPreset = computed(() => this.prefsSvc.fontPreset());

  protected goBack(): void {
    this.location.back();
  }

  protected setLocale(locale: Locale): void {
    this.i18n.setLocale(locale);
  }

  protected setTheme(theme: 'light' | 'dark'): void {
    this.prefsSvc.setTheme(theme);
  }

  protected setFontPreset(preset: 'small' | 'normal' | 'large'): void {
    this.prefsSvc.setFontPreset(preset);
  }

  protected onSlider(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.prefsSvc.setFontScale(value);
  }

  protected setShadow(shadow: 'full' | 'soft' | 'off'): void {
    this.prefsSvc.setShadow(shadow);
  }

  protected setReducedMotion(on: boolean): void {
    this.prefsSvc.setReducedMotion(on);
  }

  protected setAccordionLayout(layout: 'horizontal' | 'vertical'): void {
    this.prefsSvc.setAccordionLayout(layout);
  }
}
