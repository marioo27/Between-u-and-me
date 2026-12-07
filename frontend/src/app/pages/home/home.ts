import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import { GameAtmosphere } from '../../shared/game-atmosphere/game-atmosphere';
import { GAME_ATMOSPHERE } from '../../shared/game-atmosphere/game-atmosphere.model';
import { SiteMenu } from '../../shared/site-menu/site-menu';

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
  protected readonly atm = computed(() => {
    const base = GAME_ATMOSPHERE.home;
    return { ...base, ...surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme) };
  });
  protected readonly markSrc = computed(() =>
    this.prefs.prefs().theme === 'dark' ? '/brand/mark.png' : '/brand/mark-paper.png',
  );
  protected readonly t = inject(I18nService).t;
}
