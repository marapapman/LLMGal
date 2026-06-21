export type Color = string;

export function isRealPhaserScene(scene: unknown): boolean {
  if (scene === null || typeof scene !== 'object') return false;
  const s = scene as Record<string, unknown>;
  return typeof s.add === 'object' && s.add !== null && typeof (s.add as Record<string, unknown>).image === 'function' && s.sys !== undefined;
}

export interface TextOp {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  options?: Record<string, unknown>;
}

function parseColor(color: Color): [number, number, number, number] {
  const normalized = color.startsWith('#') ? color.slice(1) : color;
  if (normalized.length === 3) {
    const r = parseInt(normalized[0] + normalized[0], 16);
    const g = parseInt(normalized[1] + normalized[1], 16);
    const b = parseInt(normalized[2] + normalized[2], 16);
    return [r, g, b, 255];
  }
  if (normalized.length === 4) {
    const r = parseInt(normalized[0] + normalized[0], 16);
    const g = parseInt(normalized[1] + normalized[1], 16);
    const b = parseInt(normalized[2] + normalized[2], 16);
    const a = parseInt(normalized[3] + normalized[3], 16);
    return [r, g, b, a];
  }
  if (normalized.length === 6) {
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return [r, g, b, 255];
  }
  if (normalized.length === 8) {
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    const a = parseInt(normalized.slice(6, 8), 16);
    return [r, g, b, a];
  }
  return [0, 0, 0, 0];
}

function formatColor(r: number, g: number, b: number, a: number): Color {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const rc = clamp(r).toString(16).padStart(2, '0').toUpperCase();
  const gc = clamp(g).toString(16).padStart(2, '0').toUpperCase();
  const bc = clamp(b).toString(16).padStart(2, '0').toUpperCase();
  const ac = clamp(a).toString(16).padStart(2, '0').toUpperCase();
  if (a === 255) return `#${rc}${gc}${bc}`;
  return `#${rc}${gc}${bc}${ac}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r = l, g = l, b = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    r = hue2rgb(h + 1 / 3);
    g = hue2rgb(h);
    b = hue2rgb(h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export class Bitmap {
  width: number;
  height: number;
  textureKey?: string;
  textOps: TextOp[] = [];
  private _pixels: Uint8ClampedArray;
  private _disposed = false;
  private _scene?: unknown;
  private _texture?: unknown;

  constructor(width: number, height: number);
  constructor(key: string, scene: unknown);
  constructor(a: number | string, b?: unknown) {
    if (typeof a === 'string') {
      this._scene = b;
      if (b == null) {
        this.width = 1;
        this.height = 1;
      } else {
        const texture = (this._scene as { textures: { get: (k: string) => { getSourceImage: () => { width: number; height: number } } } }).textures.get(a);
        const source = texture.getSourceImage();
        this.width = source.width;
        this.height = source.height;
        if (isRealPhaserScene(this._scene)) {
          this.textureKey = a;
        }
      }
    } else {
      this.width = a;
      this.height = (b as number | undefined) ?? a;
    }
    this._pixels = new Uint8ClampedArray(this.width * this.height * 4);
  }

  get disposed(): boolean {
    return this._disposed;
  }

  private _guard(): void {
    if (this._disposed) {
      throw new Error('Bitmap is disposed');
    }
  }

  private _index(x: number, y: number): number {
    return (y * this.width + x) * 4;
  }

  private _inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  private _markDirty(): void {
    if (this._texture && typeof (this._texture as { update?: () => void }).update === 'function') {
      (this._texture as { update: () => void }).update();
    }
  }

  get_pixel(x: number, y: number): Color {
    this._guard();
    if (!this._inBounds(x, y)) return '#00000000';
    const i = this._index(x, y);
    return formatColor(this._pixels[i], this._pixels[i + 1], this._pixels[i + 2], this._pixels[i + 3]);
  }

  set_pixel(x: number, y: number, color: Color): void {
    this._guard();
    if (!this._inBounds(x, y)) return;
    const [r, g, b, a] = parseColor(color);
    const i = this._index(x, y);
    this._pixels[i] = r;
    this._pixels[i + 1] = g;
    this._pixels[i + 2] = b;
    this._pixels[i + 3] = a;
    this._markDirty();
  }

  fill_rect(x: number, y: number, width: number, height: number, color: Color): void {
    this._guard();
    const [r, g, b, a] = parseColor(color);
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + width);
    const y1 = Math.min(this.height, y + height);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const i = this._index(px, py);
        this._pixels[i] = r;
        this._pixels[i + 1] = g;
        this._pixels[i + 2] = b;
        this._pixels[i + 3] = a;
      }
    }
    this._markDirty();
  }

  gradient_fill_rect(x: number, y: number, width: number, height: number, color1: Color, color2: Color, vertical = false): void {
    this._guard();
    const [r1, g1, b1, a1] = parseColor(color1);
    const [r2, g2, b2, a2] = parseColor(color2);
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + width);
    const y1 = Math.min(this.height, y + height);
    const denom = vertical ? Math.max(1, height - 1) : Math.max(1, width - 1);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const t = vertical ? (py - y) / denom : (px - x) / denom;
        const r = lerp(r1, r2, t);
        const g = lerp(g1, g2, t);
        const b = lerp(b1, b2, t);
        const a = lerp(a1, a2, t);
        const i = this._index(px, py);
        this._pixels[i] = r;
        this._pixels[i + 1] = g;
        this._pixels[i + 2] = b;
        this._pixels[i + 3] = a;
      }
    }
    this._markDirty();
  }

  clear(): void {
    this._guard();
    this._pixels.fill(0);
    this.textOps = [];
    this._markDirty();
  }

  blt(x: number, y: number, width: number, height: number, src: Bitmap, srcX: number, srcY: number): void {
    this._guard();
    src._guard();
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + width);
    const y1 = Math.min(this.height, y + height);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const sx = srcX + (px - x);
        const sy = srcY + (py - y);
        if (!src._inBounds(sx, sy)) continue;
        const di = this._index(px, py);
        const si = src._index(sx, sy);
        const sa = src._pixels[si + 3] / 255;
        if (sa === 0) continue;
        if (sa === 1) {
          this._pixels[di] = src._pixels[si];
          this._pixels[di + 1] = src._pixels[si + 1];
          this._pixels[di + 2] = src._pixels[si + 2];
          this._pixels[di + 3] = src._pixels[si + 3];
        } else {
          const inv = 1 - sa;
          this._pixels[di] = src._pixels[si] * sa + this._pixels[di] * inv;
          this._pixels[di + 1] = src._pixels[si + 1] * sa + this._pixels[di + 1] * inv;
          this._pixels[di + 2] = src._pixels[si + 2] * sa + this._pixels[di + 2] * inv;
          this._pixels[di + 3] = Math.min(255, this._pixels[di + 3] + src._pixels[si + 3]);
        }
      }
    }
    this._markDirty();
  }

  stretch_blt(x: number, y: number, width: number, height: number, src: Bitmap, srcX: number, srcY: number, srcWidth: number, srcHeight: number): void {
    this._guard();
    src._guard();
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + width);
    const y1 = Math.min(this.height, y + height);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const u = (px - x) / width;
        const v = (py - y) / height;
        const sx = Math.floor(srcX + u * srcWidth);
        const sy = Math.floor(srcY + v * srcHeight);
        if (!src._inBounds(sx, sy)) continue;
        const di = this._index(px, py);
        const si = src._index(sx, sy);
        const sa = src._pixels[si + 3] / 255;
        if (sa === 0) continue;
        if (sa === 1) {
          this._pixels[di] = src._pixels[si];
          this._pixels[di + 1] = src._pixels[si + 1];
          this._pixels[di + 2] = src._pixels[si + 2];
          this._pixels[di + 3] = src._pixels[si + 3];
        } else {
          const inv = 1 - sa;
          this._pixels[di] = src._pixels[si] * sa + this._pixels[di] * inv;
          this._pixels[di + 1] = src._pixels[si + 1] * sa + this._pixels[di + 1] * inv;
          this._pixels[di + 2] = src._pixels[si + 2] * sa + this._pixels[di + 2] * inv;
          this._pixels[di + 3] = Math.min(255, this._pixels[di + 3] + src._pixels[si + 3]);
        }
      }
    }
    this._markDirty();
  }

  draw_text(x: number, y: number, width: number, height: number, text: string, options?: Record<string, unknown>): void {
    this._guard();
    this.textOps.push({ x, y, width, height, text, options });
  }

  hue_change(hue: number): void {
    this._guard();
    const count = this.width * this.height;
    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      const a = this._pixels[idx + 3];
      if (a === 0) continue;
      const [h, s, l] = rgbToHsl(this._pixels[idx], this._pixels[idx + 1], this._pixels[idx + 2]);
      const [r, g, b] = hslToRgb((h + hue / 360) % 1, s, l);
      this._pixels[idx] = r;
      this._pixels[idx + 1] = g;
      this._pixels[idx + 2] = b;
    }
    this._markDirty();
  }

  dispose(): void {
    this._disposed = true;
    this._pixels = new Uint8ClampedArray(0);
    if (this._texture && typeof (this._texture as { destroy?: () => void }).destroy === 'function') {
      (this._texture as { destroy: () => void }).destroy();
    }
    this._texture = undefined;
  }
}
