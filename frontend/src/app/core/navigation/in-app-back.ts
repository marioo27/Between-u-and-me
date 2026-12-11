import { Injectable } from '@angular/core';

/**
 * Virtual history layers for in-page steps (game play, dialogs).
 * Browser / gesture back pops one layer instead of leaving the route.
 */
@Injectable({ providedIn: 'root' })
export class InAppBackService {
  private readonly layers: Array<{ key: string; onBack: () => void }> = [];
  private suppress = 0;
  private listening = false;

  /** Idempotent: safe to call from App bootstrap. */
  start(): void {
    if (this.listening || typeof window === 'undefined') return;
    this.listening = true;
    window.addEventListener('popstate', () => this.handlePop());
  }

  /**
   * Push a virtual step. `onBack` runs when the user navigates back onto it.
   * Re-pushing the same top key only refreshes the callback.
   */
  push(key: string, onBack: () => void): void {
    this.start();
    const top = this.layers[this.layers.length - 1];
    if (top?.key === key) {
      top.onBack = onBack;
      return;
    }
    history.pushState({ bumInApp: key }, '');
    this.layers.push({ key, onBack });
  }

  /** True if this key is currently on the stack. */
  has(key: string): boolean {
    return this.layers.some((l) => l.key === key);
  }

  /**
   * Drop this key and everything above it, syncing the browser history
   * (for Salir / Otra partida / close dialog via button).
   */
  release(key: string): void {
    const idx = this.layers.findIndex((l) => l.key === key);
    if (idx < 0) return;
    const n = this.layers.length - idx;
    this.layers.length = idx;
    if (n > 0) {
      this.suppress += n;
      history.go(-n);
    }
  }

  /**
   * Clear all layers without touching history (call on route destroy so
   * orphaned popstates become no-ops).
   */
  detach(): void {
    this.layers.length = 0;
  }

  private handlePop(): void {
    if (this.suppress > 0) {
      this.suppress -= 1;
      return;
    }
    const layer = this.layers.pop();
    layer?.onBack();
  }
}
