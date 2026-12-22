import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FitLabelsService } from './core/fit-labels/fit-labels';
import { InAppBackService } from './core/navigation/in-app-back';
import { PreferencesService } from './core/preferences/preferences';
import { PageMetaService } from './core/seo/page-meta';
import { BrandSplash } from './shared/brand-splash/brand-splash';

@Component({
  imports: [RouterOutlet, BrandSplash],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  /** Eager apply stored theme / font / shadow on boot. */
  private readonly _prefs = inject(PreferencesService);
  private readonly fitLabels = inject(FitLabelsService);
  private readonly inAppBack = inject(InAppBackService);
  private readonly pageMeta = inject(PageMetaService);

  protected readonly title = signal('between-u-and-me');
  protected readonly splashDone = signal(false);

  constructor() {
    this.fitLabels.start();
    this.inAppBack.start();
    this.pageMeta.start();
  }

  protected onSplashClosed(): void {
    this.splashDone.set(true);
  }
}
