import { Injectable, effect, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { I18nService, type MessageKey } from '../i18n/i18n';

export type PageId =
  | 'home'
  | 'nhie'
  | 'impostor'
  | 'whoami'
  | 'cantante'
  | 'draft'
  | 'rng'
  | 'names'
  | 'room'
  | 'personalization'
  | 'credits'
  | 'notFound';

const PAGE_TITLE: Record<PageId, MessageKey | null> = {
  home: null,
  nhie: 'nhieTitle',
  impostor: 'impostorTitle',
  whoami: 'whoamiTitle',
  cantante: 'cantanteTitle',
  draft: 'draftTitle',
  rng: 'rngTitle',
  names: 'namesTitle',
  room: 'roomTitle',
  personalization: 'prefsTitle',
  credits: 'creditsTitle',
  notFound: 'notFoundTitle',
};

const PAGE_DESCRIPTION: Record<PageId, MessageKey> = {
  home: 'metaHome',
  nhie: 'metaNhie',
  impostor: 'metaImpostor',
  whoami: 'metaWhoami',
  cantante: 'metaCantante',
  draft: 'metaDraft',
  rng: 'metaRng',
  names: 'metaNames',
  room: 'metaRoom',
  personalization: 'metaPersonalization',
  credits: 'metaCredits',
  notFound: 'metaNotFound',
};

const SITE = 'Between U & Me';

@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly i18n = inject(I18nService);
  private started = false;

  start(): void {
    if (this.started) return;
    this.started = true;

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.apply());

    effect(() => {
      this.i18n.locale();
      this.apply();
    });
  }

  private apply(): void {
    const page = this.currentPage();
    const copy = this.i18n.t();
    const pageTitle = PAGE_TITLE[page];
    const titleLabel = pageTitle ? messageText(copy[pageTitle]) : '';
    const title = titleLabel ? `${titleLabel} · ${SITE}` : SITE;
    const description = messageText(copy[PAGE_DESCRIPTION[page]]);

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });

    if (page === 'notFound') {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
    } else {
      this.meta.removeTag('name="robots"');
    }
  }

  private currentPage(): PageId {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const page = route.data['page'];
    return isPageId(page) ? page : 'notFound';
  }
}

function isPageId(value: unknown): value is PageId {
  return typeof value === 'string' && value in PAGE_TITLE;
}

function messageText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
