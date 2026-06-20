import { Bitmap } from '../Bitmap';
import { Sprite } from '../Sprite';

const BACKGROUND_CENTER = '#000000';
const BACKGROUND_EDGE = '#1a1a1a';
const BACKGROUND_CORNER = '#333333';
const BORDER_COLOR = '#FFFFFF';
const CURSOR_FILL = '#FFFFFF';

export class WindowBase {
  x: number;
  y: number;
  width: number;
  height: number;
  contents: Bitmap;
  cursor_rect = { x: 0, y: 0, width: 0, height: 0 };
  private _disposed = false;
  private _sprites: Sprite[] = [];

  constructor(x: number, y: number, width: number, height: number) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.contents = new Bitmap(Math.max(1, width - 32), Math.max(1, height - 32));
  }

  get disposed(): boolean {
    return this._disposed;
  }

  dispose(): void {
    this._disposed = true;
    this.contents.dispose();
    this._sprites.forEach(sprite => sprite.dispose());
    this._sprites = [];
  }

  update(): void {
    // Update cursor animation, etc.
  }

  refresh(): void {
    this.contents.clear();
    this.draw_background();
    this.draw_border();
  }

  protected draw_background(): void {
    // 9-slice background simulation using fill_rect.
    const w = this.contents.width;
    const h = this.contents.height;
    const corner = 16;
    const edge = 8;

    // Center
    this.contents.fill_rect(corner, corner, Math.max(0, w - corner * 2), Math.max(0, h - corner * 2), BACKGROUND_CENTER);
    // Top edge
    this.contents.fill_rect(corner, 0, Math.max(0, w - corner * 2), edge, BACKGROUND_EDGE);
    // Bottom edge
    this.contents.fill_rect(corner, Math.max(0, h - edge), Math.max(0, w - corner * 2), edge, BACKGROUND_EDGE);
    // Left edge
    this.contents.fill_rect(0, corner, edge, Math.max(0, h - corner * 2), BACKGROUND_EDGE);
    // Right edge
    this.contents.fill_rect(Math.max(0, w - edge), corner, edge, Math.max(0, h - corner * 2), BACKGROUND_EDGE);
    // Corners
    this.contents.fill_rect(0, 0, corner, corner, BACKGROUND_CORNER);
    this.contents.fill_rect(Math.max(0, w - corner), 0, corner, corner, BACKGROUND_CORNER);
    this.contents.fill_rect(0, Math.max(0, h - corner), corner, corner, BACKGROUND_CORNER);
    this.contents.fill_rect(Math.max(0, w - corner), Math.max(0, h - corner), corner, corner, BACKGROUND_CORNER);
  }

  protected draw_border(): void {
    const w = this.contents.width;
    const h = this.contents.height;
    const border = 2;
    // Top
    this.contents.fill_rect(0, 0, w, border, BORDER_COLOR);
    // Bottom
    this.contents.fill_rect(0, Math.max(0, h - border), w, border, BORDER_COLOR);
    // Left
    this.contents.fill_rect(0, 0, border, h, BORDER_COLOR);
    // Right
    this.contents.fill_rect(Math.max(0, w - border), 0, border, h, BORDER_COLOR);
  }

  draw_cursor_rect(x: number, y: number, width: number, height: number): void {
    this.contents.fill_rect(x, y, width, height, CURSOR_FILL);
  }

  draw_text(x: number, y: number, width: number, height: number, text: string, options?: Record<string, unknown>): void {
    this.contents.draw_text(x, y, width, height, text, options);
  }

  draw_icon(_x: number, _y: number, _icon_index: number): void {
    // Draw icon from iconset.
  }

  draw_actor_name(_actor: { name: string }, _x: number, _y: number, _width?: number): void {
    // Draw actor name.
  }

  draw_actor_class(_actor: { className: string }, _x: number, _y: number, _width?: number): void {
    // Draw actor class.
  }

  draw_actor_level(_actor: { level: number }, _x: number, _y: number): void {
    // Draw actor level.
  }

  draw_actor_hp(_actor: { hp: number; mhp: number }, _x: number, _y: number, _width?: number): void {
    // Draw actor HP bar.
  }

  draw_actor_mp(_actor: { mp: number; mmp: number }, _x: number, _y: number, _width?: number): void {
    // Draw actor MP bar.
  }
}
