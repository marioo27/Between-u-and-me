import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-mark',
  imports: [RouterLink],
  template: `
    <a class="page-home" routerLink="/" [attr.aria-label]="label()">
      <img
        class="page-home__mark page-home__mark--light"
        src="/brand/mark-paper.webp"
        width="28"
        height="28"
        alt=""
      />
      <img
        class="page-home__mark page-home__mark--dark"
        src="/brand/mark.webp"
        width="28"
        height="28"
        alt=""
      />
      @if (withLabel()) {
        <span class="page-home__label">{{ label() }}</span>
      }
    </a>
  `,
  styles: `
    :host {
      display: block;
      flex: 0 0 auto;
      min-width: 0;
    }

    .page-home {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      min-height: 2.75rem;
      color: inherit;
      text-decoration: none;
    }

    .page-home__mark {
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 6px;
      object-fit: cover;
      flex: 0 0 auto;
    }

    .page-home__mark--dark {
      display: none;
    }

    :host-context(html[data-theme='dark']) .page-home__mark--light {
      display: none;
    }

    :host-context(html[data-theme='dark']) .page-home__mark--dark {
      display: block;
    }

    .page-home__label {
      font: 600 var(--text-sm) / 1.2 var(--font-outlier);
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.2em;
      white-space: nowrap;
    }

    @media (max-width: 40rem) {
      :host(.page-home--compact) .page-home__label {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
    }
  `,
})
export class HomeMark {
  readonly label = input('Between U & Me');
  /** Game bars hide the wordmark text under 40rem; title-only pages keep the mark alone. */
  readonly withLabel = input(true);
}
