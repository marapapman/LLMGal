import { WindowSelectable } from './WindowSelectable';
import type { Game_Actor } from '../../data/Game_Actor';
import skillsJson from '../../../public/data/Skills.json';

export interface SkillEntry {
  id: number;
  name: string;
  description: string;
  spCost: number;
}

interface SkillData {
  id: number;
  name: string;
  description: string;
  sp_cost: number;
}

export class Window_Skill extends WindowSelectable {
  private readonly _actor: Game_Actor;
  private readonly _entries: SkillEntry[];
  private readonly _onSelect?: (entry: SkillEntry | null) => void;

  constructor(x: number, y: number, width: number, height: number, actor: Game_Actor, onSelect?: (entry: SkillEntry | null) => void) {
    super(x, y, width, height, 0, 32);
    this._actor = actor;
    this._onSelect = onSelect;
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

  get selectedSkill(): SkillEntry | null {
    return this._entries[this.index] ?? null;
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
      `${entry.name} ${entry.spCost}SP`,
      { align: 'left' },
    );
  }

  private _buildEntries(): SkillEntry[] {
    return this._actor.skills
      .map((id) => {
        const data = skillsJson[id] as SkillData | undefined;
        if (!data) {
          return null;
        }
        return {
          id: data.id,
          name: data.name ?? '',
          description: data.description ?? '',
          spCost: data.sp_cost ?? 0,
        };
      })
      .filter((entry): entry is SkillEntry => entry != null);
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
