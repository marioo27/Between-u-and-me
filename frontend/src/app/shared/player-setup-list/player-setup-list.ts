import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export type SetupListPlayer = { id: string; name: string };

export type SetupListRestore = { player: SetupListPlayer; index: number };

const PLAYER_NAME_MAX = 20;
const UNDO_MS = 5000;

function clipGraphemes(value: string, max: number): string {
  const chars = [...value];
  if (chars.length <= max) return value;
  return chars.slice(0, max).join('');
}

@Component({
  selector: 'app-player-setup-list',
  styleUrl: './player-setup-list.css',
  templateUrl: './player-setup-list.html',
})
export class PlayerSetupList {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly listEl = viewChild<ElementRef<HTMLElement>>('list');
  private undoTimer: ReturnType<typeof setTimeout> | null = null;

  /** Players currently in the list (order = play order). */
  readonly players = input.required<SetupListPlayer[]>();
  /** Accessible label for the reorder handle. */
  readonly reorderLabel = input.required<string>();
  /** Accessible label for the remove (×) control. */
  readonly removeLabel = input.required<string>();
  /** Accessible label for each name field. */
  readonly nameLabel = input.required<string>();
  /** Shown when the list has no players yet. */
  readonly emptyLabel = input('');
  /** When false, rows are read-only (guests in a room lobby). */
  readonly editable = input(true);
  /** Undo control label. Empty hides the undo bar. */
  readonly undoLabel = input('');
  /** Status line after a remove, with `{name}` replaced. */
  readonly removedLabel = input('');

  readonly rename = output<{ id: string; name: string }>();
  readonly remove = output<string>();
  readonly reorder = output<{ from: number; to: number }>();
  readonly restore = output<SetupListRestore>();

  protected readonly nameMax = PLAYER_NAME_MAX;
  protected readonly dragFrom = signal<number | null>(null);
  protected readonly pendingUndo = signal<SetupListRestore | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => this.clearUndoTimer());
  }

  protected removedText(): string {
    const pending = this.pendingUndo();
    if (!pending) return '';
    const name = pending.player.name.length ? pending.player.name : '·';
    const template = this.removedLabel();
    return template ? template.replace('{name}', name) : name;
  }

  protected onNameInput(id: string, value: string): void {
    this.rename.emit({ id, name: clipGraphemes(value, PLAYER_NAME_MAX) });
  }

  protected removePlayer(id: string): void {
    const list = this.players();
    const index = list.findIndex((p) => p.id === id);
    const player = index >= 0 ? list[index] : undefined;
    this.remove.emit(id);
    if (!player || !this.undoLabel()) return;
    this.clearUndoTimer();
    this.pendingUndo.set({ player, index });
    this.undoTimer = setTimeout(() => this.pendingUndo.set(null), UNDO_MS);
  }

  protected undoRemove(): void {
    const pending = this.pendingUndo();
    if (!pending) return;
    this.clearUndoTimer();
    this.pendingUndo.set(null);
    this.restore.emit(pending);
  }

  protected startReorder(index: number, event: PointerEvent): void {
    if (!this.editable()) return;
    if (event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget;
    if (target instanceof HTMLElement) {
      target.setPointerCapture(event.pointerId);
    }
    this.dragFrom.set(index);
  }

  protected moveReorder(event: PointerEvent): void {
    if (!this.editable()) return;
    const from = this.dragFrom();
    if (from === null) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const row = hit instanceof Element ? hit.closest('[data-name-index]') : null;
    if (!(row instanceof HTMLElement)) return;
    const to = Number(row.dataset['nameIndex']);
    if (!Number.isInteger(to) || to === from) return;
    this.animateReorder(() => {
      this.reorder.emit({ from, to });
      this.dragFrom.set(to);
    });
  }

  protected endReorder(): void {
    this.dragFrom.set(null);
  }

  private clearUndoTimer(): void {
    if (this.undoTimer) {
      clearTimeout(this.undoTimer);
      this.undoTimer = null;
    }
  }

  private animateReorder(mutate: () => void): void {
    const root = this.listEl()?.nativeElement;
    if (!root) {
      mutate();
      return;
    }

    const before = new Map<string, DOMRect>();
    for (const row of Array.from(
      root.querySelectorAll<HTMLElement>('.player-list__row'),
    )) {
      const id = row.dataset['nameId'];
      if (id) before.set(id, row.getBoundingClientRect());
    }

    mutate();

    afterNextRender(
      () => {
        for (const row of Array.from(
          root.querySelectorAll<HTMLElement>('.player-list__row'),
        )) {
          const id = row.dataset['nameId'];
          if (!id) continue;
          const first = before.get(id);
          if (!first) continue;
          const last = row.getBoundingClientRect();
          const dy = first.top - last.top;
          if (Math.abs(dy) < 1) continue;
          row.animate(
            [
              { transform: `translateY(${dy}px)` },
              { transform: 'translateY(0)' },
            ],
            {
              duration: 240,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            },
          );
        }
      },
      { injector: this.injector },
    );
  }
}
