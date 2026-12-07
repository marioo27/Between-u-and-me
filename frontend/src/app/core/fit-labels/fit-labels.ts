import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

const MIN_PX = 10;
const SELECTOR = 'a.die, button.die, .die';

function overflows(el: HTMLElement): boolean {
  // Horizontal: a word still wider than the box.
  // Vertical safety: rare, but catch clipped multi-line paint.
  return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2;
}

function fitElement(el: HTMLElement): void {
  // Reset stylesheet size. Center + wrap at spaces; shrink only if still overflowing.
  el.style.fontSize = '';
  el.style.whiteSpace = 'normal';
  el.style.textAlign = 'center';
  el.style.overflowWrap = 'normal';
  el.style.wordBreak = 'normal';
  el.style.hyphens = 'none';
  el.style.textWrap = 'pretty';

  let size = parseFloat(getComputedStyle(el).fontSize);
  if (!Number.isFinite(size) || size <= 0) return;

  // Expanded display fonts can paint wider than layout metrics — leave a little slack.
  let guard = 60;
  while (guard-- > 0 && size > MIN_PX && overflows(el)) {
    size -= 0.5;
    el.style.fontSize = `${size}px`;
  }
}

function fitAll(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>(SELECTOR).forEach(fitElement);
}

/**
 * Fits `.die` labels: wrap on spaces (never mid-word), then shrink font if needed.
 * Text stays centered.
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
