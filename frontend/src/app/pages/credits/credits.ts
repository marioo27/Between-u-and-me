import { Component, inject } from '@angular/core';
import { Location } from '@angular/common';
import { I18nService } from '../../core/i18n/i18n';
import { HomeMark } from '../../shared/home-mark/home-mark';
import { SiteMenu } from '../../shared/site-menu/site-menu';

@Component({
  imports: [SiteMenu, HomeMark],
  selector: 'app-credits',
  styleUrl: './credits.css',
  templateUrl: './credits.html',
})
export class Credits {
  private readonly i18n = inject(I18nService);
  private readonly location = inject(Location);
  protected readonly t = this.i18n.t;

  protected goBack(): void {
    this.location.back();
  }
}
