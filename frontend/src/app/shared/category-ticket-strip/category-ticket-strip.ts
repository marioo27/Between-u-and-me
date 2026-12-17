import { Component, computed, input, output } from '@angular/core';

export type CategoryTicketOption = { id: string; label: string };

@Component({
  selector: 'app-category-ticket-strip',
  styleUrl: './category-ticket-strip.css',
  templateUrl: './category-ticket-strip.html',
})
export class CategoryTicketStrip {
  private static nextId = 0;
  protected readonly panelId = `cat-strip-panel-${CategoryTicketStrip.nextId++}`;

  /** Full category list (id + display label). */
  readonly categories = input.required<CategoryTicketOption[]>();
  /** Currently selected category ids. */
  readonly selectedIds = input.required<string[]>();
  /** Whether the floating picker is open. */
  readonly open = input(false);
  /** Screen-reader / summary text (e.g. “3 selected”). */
  readonly summary = input.required<string>();
  /** Label for the “all categories” chip. */
  readonly allLabel = input.required<string>();
  /** Accessible name for the chip group / dialog. */
  readonly panelLabel = input.required<string>();
  /** Close control on the floating panel. */
  readonly closeLabel = input.required<string>();
  /** Hint under the strip (e.g. “Tap to edit”). */
  readonly editHint = input.required<string>();
  /** True when every category is selected. */
  readonly allSelected = input(false);

  readonly openToggle = output<void>();
  readonly close = output<void>();
  readonly toggleAll = output<void>();
  readonly toggleCategory = output<string>();

  protected readonly selectedLabels = computed(() => {
    const selected = new Set(this.selectedIds());
    return this.categories()
      .filter((c) => selected.has(c.id))
      .map((c) => c.label);
  });

  /** Duplicate for seamless marquee when enough tickets. */
  protected readonly marqueeLabels = computed(() => {
    const labels = this.selectedLabels();
    if (labels.length === 0) return [];
    if (labels.length < 3) return labels;
    return [...labels, ...labels];
  });

  protected readonly shouldMarquee = computed(() => this.selectedLabels().length >= 3);

  protected onStripActivate(): void {
    this.openToggle.emit();
  }

  protected onClose(): void {
    this.close.emit();
  }

  protected onOutsidePointer(event: PointerEvent, root: HTMLElement): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && root.contains(target)) return;
    this.close.emit();
  }

  protected isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }
}
