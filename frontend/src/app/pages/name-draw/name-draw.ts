import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n';
import { HomeMark } from '../../shared/home-mark/home-mark';
import {
  PlayerSetupList,
  type SetupListRestore,
} from '../../shared/player-setup-list/player-setup-list';
import { SiteMenu } from '../../shared/site-menu/site-menu';
import {
  NAME_DRAW_MAX,
  NAME_DRAW_MIN,
  canUseNames,
  clampGroupCount,
  groupCountForSize,
  groupSizes,
  pickName,
  recommendedGroupCount,
  splitIntoGroups,
  usableNames,
  type NamedPerson,
} from './name-draw-deal';

const NAME_MAX = 20;

let nameSeq = 0;
function nextNameId(): string {
  nameSeq += 1;
  return `n-${nameSeq}`;
}

function clipName(value: string): string {
  const chars = [...value];
  if (chars.length <= NAME_MAX) return value;
  return chars.slice(0, NAME_MAX).join('');
}

@Component({
  imports: [RouterLink, SiteMenu, PlayerSetupList, HomeMark],
  selector: 'app-name-draw',
  styleUrl: './name-draw.css',
  templateUrl: './name-draw.html',
})
export class NameDraw {
  private readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly nameMax = NAME_MAX;
  protected readonly maxNames = NAME_DRAW_MAX;

  protected readonly people = signal<NamedPerson[]>([]);
  protected readonly nameDraft = signal('');
  protected readonly nameTouched = signal(false);
  protected readonly noRepeat = signal(true);
  protected readonly picked = signal<string | null>(null);
  protected readonly history = signal<string[]>([]);
  protected readonly usedIds = signal<string[]>([]);
  protected readonly reshuffled = signal(false);
  protected readonly groupCount = signal(2);
  protected readonly groupCountTouched = signal(false);
  protected readonly groups = signal<NamedPerson[][]>([]);

  protected readonly readyNames = computed(() => usableNames(this.people()));
  protected readonly canAct = computed(() => canUseNames(this.people()));
  protected readonly recommended = computed(() => recommendedGroupCount(this.readyNames().length));
  protected readonly activeGroupCount = computed(() =>
    clampGroupCount(this.readyNames().length, this.groupCount()),
  );
  protected readonly sizes = computed(() =>
    groupSizes(this.readyNames().length, this.activeGroupCount()),
  );
  protected readonly targetSize = computed(() => {
    const sizes = this.sizes();
    return sizes.length ? Math.max(...sizes) : 1;
  });
  protected readonly nameNeedError = computed(
    () => this.nameTouched() && this.nameDraft().trim().length === 0,
  );
  protected readonly listFull = computed(() => this.people().length >= NAME_DRAW_MAX);

  protected onNameInput(value: string): void {
    this.nameDraft.set(clipName(value));
    if (value.trim()) this.nameTouched.set(false);
  }

  protected addName(): void {
    const value = this.nameDraft().trim();
    if (!value) {
      this.nameTouched.set(true);
      return;
    }
    if (this.listFull()) return;
    this.people.update((list) => [...list, { id: nextNameId(), name: value }]);
    this.nameDraft.set('');
    this.nameTouched.set(false);
    this.onRosterChanged();
  }

  protected renamePerson(event: { id: string; name: string }): void {
    this.people.update((list) =>
      list.map((person) => (person.id === event.id ? { ...person, name: event.name } : person)),
    );
    this.onRosterChanged();
  }

  protected removePerson(id: string): void {
    this.people.update((list) => list.filter((person) => person.id !== id));
    this.onRosterChanged();
  }

  protected restorePerson(event: SetupListRestore): void {
    this.people.update((list) => {
      if (list.some((person) => person.id === event.player.id)) return list;
      const next = [...list];
      next.splice(Math.min(event.index, next.length), 0, event.player);
      return next;
    });
    this.onRosterChanged();
  }

  protected reorderPeople(event: { from: number; to: number }): void {
    this.people.update((list) => {
      const next = [...list];
      const [moved] = next.splice(event.from, 1);
      if (!moved) return list;
      next.splice(event.to, 0, moved);
      return next;
    });
  }

  protected toggleNoRepeat(): void {
    this.noRepeat.update((value) => !value);
    this.usedIds.set([]);
    this.reshuffled.set(false);
  }

  protected drawName(): void {
    if (!this.canAct()) return;
    const result = pickName(this.people(), this.noRepeat(), this.usedIds());
    if (!result) return;
    this.picked.set(result.name);
    this.usedIds.set(result.used);
    this.reshuffled.set(result.reshuffled);
    this.history.update((items) => [result.name, ...items].slice(0, 24));
  }

  protected clearPick(): void {
    this.picked.set(null);
    this.history.set([]);
    this.usedIds.set([]);
    this.reshuffled.set(false);
  }

  protected useRecommendedGroups(): void {
    this.groupCountTouched.set(false);
    this.groupCount.set(this.recommended() || 2);
    this.groups.set([]);
  }

  protected setGroupCount(value: string | number): void {
    const next = clampGroupCount(this.readyNames().length, Number(value));
    if (next < NAME_DRAW_MIN) return;
    this.groupCountTouched.set(true);
    this.groupCount.set(next);
    this.groups.set([]);
  }

  protected bumpGroupCount(delta: number): void {
    this.setGroupCount(this.activeGroupCount() + delta);
  }

  protected setGroupSize(value: string | number): void {
    const next = groupCountForSize(this.readyNames().length, Number(value));
    if (next < NAME_DRAW_MIN) return;
    this.groupCountTouched.set(true);
    this.groupCount.set(next);
    this.groups.set([]);
  }

  protected makeGroups(): void {
    if (!this.canAct()) return;
    this.groups.set(splitIntoGroups(this.people(), this.activeGroupCount()));
  }

  protected recommendationText(): string {
    const count = this.readyNames().length;
    const groups = this.recommended();
    return this.splitText(count, groups, this.t().namesRecommend);
  }

  protected currentSplitText(): string {
    return this.splitText(this.readyNames().length, this.activeGroupCount(), this.t().namesSplit);
  }

  protected groupTitle(index: number, size: number): string {
    return this.t()
      .namesGroupTitle.replace('{n}', String(index + 1))
      .replace('{count}', String(size));
  }

  private splitText(nameCount: number, groupCount: number, template: string): string {
    const sizes = groupSizes(nameCount, groupCount);
    if (sizes.length === 0) return '';
    const same = sizes.every((size) => size === sizes[0]);
    const detail = same
      ? this.t()
          .namesSplitEven.replace('{groups}', String(sizes.length))
          .replace('{size}', String(sizes[0]))
      : this.t().namesSplitUneven.replace('{groups}', String(sizes.length)).replace('{sizes}', this.joinSizes(sizes));
    return template.replace('{detail}', detail);
  }

  private joinSizes(sizes: readonly number[]): string {
    if (sizes.length <= 1) return String(sizes[0] ?? '');
    const head = sizes.slice(0, -1).join(', ');
    const glue = this.i18n.locale() === 'es' ? ' y ' : ' and ';
    return `${head}${glue}${sizes[sizes.length - 1]}`;
  }

  private onRosterChanged(): void {
    this.picked.set(null);
    this.history.set([]);
    this.usedIds.set([]);
    this.reshuffled.set(false);
    this.groups.set([]);
    const count = this.readyNames().length;
    if (!this.groupCountTouched()) {
      this.groupCount.set(recommendedGroupCount(count) || 2);
      return;
    }
    this.groupCount.set(clampGroupCount(count, this.groupCount()) || 2);
  }
}
