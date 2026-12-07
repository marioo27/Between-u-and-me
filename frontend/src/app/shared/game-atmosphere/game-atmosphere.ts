import { Component, computed, inject, input } from '@angular/core';
import { PreferencesService } from '../../core/preferences/preferences';
import { surfaceForTheme } from '../../core/preferences/theme-surfaces';
import {
  GAME_ATMOSPHERE,
  GameAtmospherePreset,
  buildGameAtmosphereMotifs,
} from './game-atmosphere.model';

@Component({
  selector: 'app-game-atmosphere',
  styleUrl: './game-atmosphere.css',
  templateUrl: './game-atmosphere.html',
  host: {
    '[style.--atmosphere-paper]': 'theme().paper',
    '[style.--atmosphere-ink]': 'theme().ink',
  },
})
export class GameAtmosphere {
  private readonly prefs = inject(PreferencesService);
  readonly preset = input.required<GameAtmospherePreset>();

  protected readonly theme = computed(() => {
    const base = GAME_ATMOSPHERE[this.preset()];
    const surface = surfaceForTheme(base.paper, base.ink, this.prefs.prefs().theme);
    return { ...base, ...surface };
  });
  protected readonly motifs = computed(() => buildGameAtmosphereMotifs(this.preset()));
}
