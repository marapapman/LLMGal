export interface Tone {
  r: number;
  g: number;
  b: number;
  gray: number;
}

export class Viewport {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  tone: Tone = { r: 0, g: 0, b: 0, gray: 0 };
  flashDuration = 0;
  flashColor = '#FFFFFF';
  private _sprites: unknown[] = [];

  constructor(x: number, y: number, width: number, height: number, z = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.z = z;
  }

  contains(x: number, y: number): boolean {
    return x >= this.x && x < this.x + this.width && y >= this.y && y < this.y + this.height;
  }

  flash(color: string, duration: number): void {
    this.flashColor = color;
    this.flashDuration = duration;
  }

  add(sprite: unknown): void {
    this._sprites.push(sprite);
  }

  remove(sprite: unknown): void {
    const idx = this._sprites.indexOf(sprite);
    if (idx >= 0) this._sprites.splice(idx, 1);
  }
}
