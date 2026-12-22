import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** Floor so gameplay words stay readable on narrow phones (not sub-12px). */
const MIN_PX = 14;
/** Buttons + secret words / prompts / reveal names that must stay fully visible. */
const SELECTOR = [
  'a.die',
  'button.die',
  '.die',
  '.flip-card__word',
  '.flip-card__role',
  '.flip-card__meta',
  '.prompt-card__text',
  '.reveal__name',
  '.play__starts-name',
  '.room__phrase',
  '.whoami__big',
].join(', ');

function overflowsX(el: HTMLElement): boolean {
  return el.scrollWidth > el.clientWidth + 1;
}

function overflows(el: HTMLElement): boolean {
  // Horizontal: a word still wider than the box.
  // Vertical safety: rare, but catch clipped multi-line paint.
  return overflowsX(el) || el.scrollHeight > el.clientHeight + 2;
}

function resetFit(el: HTMLElement): void {
  el.style.fontSize = '';
  el.style.textAlign = 'center';
  el.style.overflowWrap = 'normal';
  el.style.wordBreak = 'normal';
  el.style.hyphens = 'none';
  el.style.textWrap = 'balance';
}

function shrinkWhile(el: HTMLElement, overflowsFn: (node: HTMLElement) => boolean): void {
  let size = parseFloat(getComputedStyle(el).fontSize);
  if (!Number.isFinite(size) || size <= 0) return;

  // Expanded display fonts can paint wider than layout metrics — leave a little slack.
  let guard = 60;
  while (guard-- > 0 && size > MIN_PX && overflowsFn(el)) {
    size -= 0.5;
    el.style.fontSize = `${size}px`;
  }
}

function fitGameplay(el: HTMLElement): void {
  resetFit(el);
  el.style.whiteSpace = 'normal';
  shrinkWhile(el, overflows);
}

function fitDie(el: HTMLElement): void {
  resetFit(el);

  // Yo Nunca stays on the previous wrap-then-shrink recipe.
  if (el.closest('app-nhie')) {
    el.style.whiteSpace = 'normal';
    shrinkWhile(el, overflows);
    return;
  }

  el.style.whiteSpace = 'nowrap';
  shrinkWhile(el, overflowsX);

  // Last resort: wrap at spaces if 14px still cannot fit the full label.
  if (overflowsX(el)) {
    el.style.whiteSpace = 'normal';
    el.style.fontSize = '';
    shrinkWhile(el, overflows);
  }
}

function fitElement(el: HTMLElement): void {
  if (el.classList.contains('die')) fitDie(el);
  else fitGameplay(el);
}

function fitAll(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>(SELECTOR).forEach(fitElement);
}

/**
 * Fits `.die` labels: keep one line when possible, shrink toward 14px, wrap at spaces only if needed.
 * Gameplay words still wrap at spaces (never mid-word). Text stays centered.
 */
@Injectable({ providedIn: 'root' })
export class FitLabelsService {
  private readonly router = inject(Router);
  private ro: ResizeObserver | null = null;
  private mo: MutationObserver | null = null;
  private scheduled = false;

  start(): void {
    if (typeof document === 'undefined' || this.ro) return;

    const schedule = () => {
      if (this.scheduled) return;
      this.scheduled = true;
      requestAnimationFrame(() => {
        this.scheduled = false;
        fitAll();
      });
    };

    this.ro = new ResizeObserver(schedule);
    this.ro.observe(document.documentElement);

    this.mo = new MutationObserver(schedule);
    this.mo.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => schedule());

    schedule();
    window.addEventListener('resize', schedule, { passive: true });
    setTimeout(schedule, 50);
    setTimeout(schedule, 300);
  }
}
