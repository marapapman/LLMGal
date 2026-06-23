import { WindowSelectable } from './WindowSelectable';
import type { Game_Actor } from '../../data/Game_Actor';
import { RPG_Kungfu, type RPG_KungfuData } from '../../data/rpg/RPG_Kungfu';
import kungfuJson from '../../../public/data/GmudKungfu.json';
import gmudSystemJson from '../../../public/data/GmudSystem.json';

export interface SkillEntry {
  id: number;
  name: string;
  level: number;
  points: number;
  equipped: boolean;
  kungfuType: number;
  listIndex: number;
  levelLabel: string;
}

interface GmudSystemData {
  levels?: unknown;
}

export class Window_Skill extends WindowSelectable {
  private readonly _actor: Game_Actor;
  private readonly _entries: SkillEntry[];
  private readonly _onSelect?: (entry: SkillEntry | null) => void;
  private _kungfuType = 0;
  private readonly _kungfus: readonly (RPG_KungfuData | null)[];
  private readonly _levelLabels: readonly string[];

  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    actor: Game_Actor,
    onSelect?: (entry: SkillEntry | null) => void,
    kungfuType = 0,
  ) {
    super(x, y, width, height, 0, 32);
    this._actor = actor;
    this._onSelect = onSelect;
    this._kungfuType = kungfuType;
    this._kungfus = kungfuJson as (RPG_KungfuData | null)[];
    const levels = (gmudSystemJson as GmudSystemData).levels;
    this._levelLabels = Array.isArray(levels) ? levels.map((entry) => String(entry ?? '')) : [];
    this._entries = this._buildEntries();
    this.item_max = this._entries.length;
    if (this.item_max > 0 && this.index < 0) {
      this.index = 0;
    }
    this.refresh();
    this._notifySelect();
  }

  get entries(): readonly SkillEntry[] {
    return this._entries;
  }

  get kungfuType(): number {
    return this._kungfuType;
  }

  get selectedSkill(): SkillEntry | null {
    return this._entries[this.index] ?? null;
  }

  get kfListIndex(): number {
    return this.selectedSkill?.listIndex ?? -1;
  }

  setKungfuType(type: number): void {
    const nextType = Math.max(0, Math.min(6, Math.floor(type)));
    if (nextType === this._kungfuType) {
      return;
    }
    this._kungfuType = nextType;
    this.index = 0;
    this.refresh();
  }

  update(): void {
    const previous = this.index;
    super.update();
    if (this.index !== previous) {
      this._notifySelect();
    }
  }

  refresh(): void {
    this._entries.length = 0;
    this._entries.push(...this._buildEntries());
    this.item_max = this._entries.length;
    if (this.index >= this.item_max) {
      this.index = Math.max(0, this.item_max - 1);
    }
    super.refresh();
    this._notifySelect();
  }

  protected draw_item(index: number): void {
    const entry = this._entries[index];
    if (!entry) {
      return;
    }
    const rect = this._itemRectForText(index);
    this.contents.draw_text(
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      `${entry.equipped ? '[E] ' : ''}${entry.name} ${entry.level}级`,
      { align: 'left' },
    );
  }

  private _buildEntries(): SkillEntry[] {
    return this._actor.kungfuList
      .map((entry, listIndex): SkillEntry | null => {
        if (entry.level <= 0) {
          return null;
        }
        const kungfu = new RPG_Kungfu(this._kungfus[entry.id] ?? { id: entry.id });
        if (!this._matchesKungfuType(kungfu.type, entry.id, entry.equipped)) {
          return null;
        }
        const labelIndex = Math.min(Math.floor(entry.level / 5), 49);
        return {
          id: entry.id,
          name: kungfu.name || `武功 ${entry.id}`,
          level: entry.level,
          points: entry.points,
          equipped: this._kungfuType === 4
            ? this._actor.parryKungfuId === entry.id
            : entry.equipped,
          kungfuType: kungfu.type,
          listIndex,
          levelLabel: this._levelLabels[labelIndex] ?? '',
        };
      })
      .filter((entry): entry is SkillEntry => entry != null);
  }

  private _matchesKungfuType(type: number, id: number, equipped: boolean): boolean {
    switch (this._kungfuType) {
      case 0:
        return type === 2;
      case 1:
        return [3, 4, 5, 6, 7].includes(type);
      case 2:
        return type === 9;
      case 3:
        return type === 1;
      case 4:
        return type === 10 || (equipped && id > 11 && [2, 3, 4, 5, 6, 7].includes(type));
      case 5:
        return type === 8;
      case 6:
        return type === 11;
      default:
        return id > 0;
    }
  }

  private _notifySelect(): void {
    this._onSelect?.(this.selectedSkill);
  }

  private _itemRectForText(index: number): { x: number; y: number; width: number; height: number } {
    const rect = this.item_rect(index);
    rect.x += 4;
    rect.width -= 8;
    return rect;
  }

  private item_rect(index: number): { x: number; y: number; width: number; height: number } {
    const row = Math.floor(index / this.column_max);
    const col = index % this.column_max;
    const item_width = (this.width - 32) / this.column_max;
    return {
      x: col * item_width,
      y: row * this.item_height,
      width: item_width,
      height: this.item_height,
    };
  }
}
