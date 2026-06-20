import { WindowSelectable } from './WindowSelectable';

export type CommandCallback = (index: number) => void;

export class WindowCommand extends WindowSelectable {
  private _commands: string[];
  private _disabled: Set<number>;
  private _callback?: CommandCallback;

  constructor(x: number, y: number, width: number, height: number, commands: string[], callback?: CommandCallback) {
    const item_height = 32;
    super(x, y, width, height, commands.length, item_height);
    this._commands = commands;
    this._disabled = new Set();
    this._callback = callback;
  }

  get item_max(): number {
    return this._commands.length;
  }

  get_command_name(index: number): string {
    return this._commands[index] ?? '';
  }

  disable_item(index: number): void {
    this._disabled.add(index);
  }

  enable_item(index: number): void {
    this._disabled.delete(index);
  }

  is_enabled(index: number): boolean {
    return !this._disabled.has(index);
  }

  cursor_down(wrap = true): void {
    if (this.item_max <= 0) return;
    const start_index = this.index;
    super.cursor_down(wrap);
    let attempts = 0;
    while (!this.is_enabled(this.index) && attempts < this.item_max) {
      super.cursor_down(wrap);
      attempts++;
    }
    if (this.index !== start_index && this._callback) {
      this._callback(this.index);
    }
  }

  cursor_up(wrap = true): void {
    if (this.item_max <= 0) return;
    const start_index = this.index;
    super.cursor_up(wrap);
    let attempts = 0;
    while (!this.is_enabled(this.index) && attempts < this.item_max) {
      super.cursor_up(wrap);
      attempts++;
    }
    if (this.index !== start_index && this._callback) {
      this._callback(this.index);
    }
  }

  protected draw_item(index: number): void {
    const name = this.get_command_name(index);
    const rect = this.item_rect_for_text(index);
    this.contents.draw_text(
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      name,
      { align: 'left' }
    );
  }

  private item_rect_for_text(index: number): { x: number; y: number; width: number; height: number } {
    const rect = this.item_rect(index);
    rect.x += 4;
    rect.width -= 8;
    return rect;
  }

  private item_rect(index: number): { x: number; y: number; width: number; height: number } {
    const row = Math.floor(index / this.column_max);
    const col = index % this.column_max;
    return {
      x: 16 + col * (this.width - 32),
      y: 16 + row * this.item_height,
      width: this.width - 32,
      height: this.item_height
    };
  }
}
