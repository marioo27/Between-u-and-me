import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';

@Component({
  imports: [RouterLink, SiteMenu, HomeMark],
  selector: 'app-not-found',
  styleUrl: './not-found.css',
  templateUrl: './not-found.html',
})
export class NotFound {
  private readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly games = [
    { route: '/nhie', titleKey: 'homeNhieTitle' },
    { route: '/impostor', titleKey: 'homeImpostorTitle' },
    { route: '/whoami', titleKey: 'homeWhoamiTitle' },
    { route: '/cantante', titleKey: 'homeCantanteTitle' },
    { route: '/draft', titleKey: 'homeDraftTitle' },
  ] as const;
}
