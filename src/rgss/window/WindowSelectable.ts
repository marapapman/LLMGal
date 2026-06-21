import { WindowBase } from './WindowBase';
import { $input } from '../../shell/globals';

export class WindowSelectable extends WindowBase {
  protected _item_max: number;
  item_height: number;
  index: number;
  private _column_max = 1;
  private _top_row = 0;

  constructor(x: number, y: number, width: number, height: number, item_max: number, item_height: number) {
    super(x, y, width, height);
    this._item_max = item_max;
    this.item_height = item_height;
    this.index = item_max > 0 ? 0 : -1;
    this._top_row = 0;
  }

  get item_max(): number {
    return this._item_max;
  }

  set item_max(value: number) {
    this._item_max = value;
  }

  get column_max(): number {
    return this._column_max;
  }

  set column_max(value: number) {
    this._column_max = Math.max(1, value);
  }

  get row_max(): number {
    return Math.ceil(this.item_max / this._column_max);
  }

  get page_max(): number {
    return Math.ceil(this.row_max / Math.max(1, this.page_row_max));
  }

  get page_row_max(): number {
    const page_height = Math.max(0, this.height - 32);
    return this.item_height > 0 ? Math.floor(page_height / this.item_height) : 0;
  }

  get page_item_max(): number {
    return this.page_row_max * this._column_max;
  }

  get_top_row(): number {
    return this._top_row;
  }

  set_top_row(row: number): void {
    if (this.item_max <= 0) return;
    const max_row = Math.max(0, this.row_max - this.page_row_max);
    this._top_row = Math.max(0, Math.min(row, max_row));
  }

  ensure_cursor_visible(): void {
    if (this.item_max <= 0 || this.index < 0) return;
    const row = Math.floor(this.index / this._column_max);
    if (row < this._top_row) {
      this._top_row = row;
    } else if (row >= this._top_row + this.page_row_max) {
      this._top_row = row - this.page_row_max + 1;
    }
  }

  cursor_down(wrap = true): void {
    if (this.item_max <= 0) return;
    if (this.index < this.item_max - this._column_max || wrap) {
      this.index = (this.index + this._column_max) % this.item_max;
    }
    this.ensure_cursor_visible();
  }

  cursor_up(wrap = true): void {
    if (this.item_max <= 0) return;
    if (this.index >= this._column_max || wrap) {
      this.index = (this.index - this._column_max + this.item_max) % this.item_max;
    }
    this.ensure_cursor_visible();
  }

  cursor_right(wrap = true): void {
    if (this.item_max <= 0 || this._column_max < 2) return;
    if (this.index % this._column_max < this._column_max - 1 || wrap) {
      this.index = (this.index + 1) % this.item_max;
    }
    this.ensure_cursor_visible();
  }

  cursor_left(wrap = true): void {
    if (this.item_max <= 0 || this._column_max < 2) return;
    if (this.index % this._column_max > 0 || wrap) {
      this.index = (this.index - 1 + this.item_max) % this.item_max;
    }
    this.ensure_cursor_visible();
  }

  cursor_pagedown(): void {
    if (this.item_max <= 0) return;
    this.index = Math.min(this.index + this.page_item_max, this.item_max - 1);
    this.ensure_cursor_visible();
  }

  cursor_pageup(): void {
    if (this.item_max <= 0) return;
    this.index = Math.max(this.index - this.page_item_max, 0);
    this.ensure_cursor_visible();
  }

  update_cursor_rect(): void {
    if (this.item_max <= 0 || this.index < 0) {
      this.cursor_rect = { x: 0, y: 0, width: 0, height: 0 };
      return;
    }
    const row = Math.floor(this.index / this._column_max) - this._top_row;
    const col = this.index % this._column_max;
    const item_width = (this.width - 32) / this._column_max;
    this.cursor_rect = {
      x: Math.floor(col * item_width),
      y: Math.floor(row * this.item_height),
      width: Math.floor(item_width),
      height: this.item_height
    };
  }

  update(): void {
    super.update();
    this.update_cursor_rect();
    if (this.active && this.item_max > 0 && $input) {
      if ($input.trigger('DOWN')) {
        this.cursor_down();
      } else if ($input.trigger('UP')) {
        this.cursor_up();
      } else if ($input.trigger('RIGHT')) {
        this.cursor_right();
      } else if ($input.trigger('LEFT')) {
        this.cursor_left();
      }
    }
  }

  is_cursor_visible(): boolean {
    if (this.item_max <= 0 || this.index < 0) return false;
    const row = Math.floor(this.index / this._column_max);
    return row >= this._top_row && row < this._top_row + this.page_row_max;
  }

  is_current_item_enabled(): boolean {
    return true;
  }

  refresh(): void {
    super.refresh();
    this.draw_all_items();
    this._syncPhaserText();
  }

  protected draw_all_items(): void {
    for (let i = 0; i < this.item_max; i++) {
      this.draw_item(i);
    }
  }

  protected draw_item(_index: number): void {
    // Override in subclasses.
  }

  protected draw_arrow_up(_x: number, _y: number): void {
    this.contents.fill_rect(_x, _y, 8, 4, '#FFFFFF');
  }

  protected draw_arrow_down(_x: number, _y: number): void {
    this.contents.fill_rect(_x, _y, 8, 4, '#FFFFFF');
  }
}
