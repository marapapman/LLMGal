import { Bitmap, isRealPhaserScene } from './Bitmap';
import { Viewport } from './Viewport';

export interface ColorFilter {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ToneFilter {
  r: number;
  g: number;
  b: number;
  gray: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  set(x: number, y: number, width: number, height: number): void;
}

export class Sprite {
  bitmap: Bitmap;
  viewport?: Viewport;
  private _x = 0;
  private _y = 0;
  private _z = 0;
  ox = 0;
  oy = 0;
  private _zoom_x = 1;
  private _zoom_y = 1;
  angle = 0;
  mirror = false;
  private _opacity = 255;
  bush_depth = 0;
  color: ColorFilter = { r: 0, g: 0, b: 0, a: 0 };
  tone: ToneFilter = { r: 0, g: 0, b: 0, gray: 0 };
  private _visible = true;
  flashDuration = 0;
  flashColor = '#FFFFFF';
  src_rect: Rect;
  private _image: unknown;

  constructor(scene: unknown, bitmap: Bitmap, viewport?: Viewport) {
    this.bitmap = bitmap;
    this.viewport = viewport;
    this.src_rect = {
      x: 0,
      y: 0,
      width: this.bitmap.width,
      height: this.bitmap.height,
      set: (x: number, y: number, w: number, h: number) => this.setSrcRect(x, y, w, h),
    };
    if (scene == null) {
      this._image = undefined;
    } else if (isRealPhaserScene(scene) && bitmap.textureKey !== undefined) {
      this._image = (scene as { add: { image: (x: number, y: number, key: string) => unknown } }).add.image(0, 0, bitmap.textureKey);
    } else {
      this._image = (scene as { add: { image: (x: number, y: number, key?: string) => unknown } }).add.image(0, 0);
    }
    if (viewport) viewport.add(this);
    this.applyAll();
  }

  get x(): number {
    return this._x;
  }

  set x(value: number) {
    this._x = value;
    this.applyPosition();
  }

  get y(): number {
    return this._y;
  }

  set y(value: number) {
    this._y = value;
    this.applyPosition();
  }

  get z(): number {
    return this._z;
  }

  set z(value: number) {
    this._z = value;
    this.applyDepth();
  }

  get zoom_x(): number {
    return this._zoom_x;
  }

  set zoom_x(value: number) {
    this._zoom_x = value;
    this.applyScale();
  }

  get zoom_y(): number {
    return this._zoom_y;
  }

  set zoom_y(value: number) {
    this._zoom_y = value;
    this.applyScale();
  }

  get opacity(): number {
    return this._opacity;
  }

  set opacity(value: number) {
    this._opacity = value;
    this.applyVisibility();
  }

  get visible(): boolean {
    return this._visible;
  }

  set visible(value: boolean) {
    this._visible = value;
    this.applyVisibility();
  }

  applyAll(): void {
    this.applyPosition();
    this.applyOrigin();
    this.applyScale();
    this.applyAngle();
    this.applyMirror();
    this.applyVisibility();
    this.applyDepth();
    this.applyTint();
    this.applyCrop();
  }

  setSrcRect(x: number, y: number, width: number, height: number): void {
    this.src_rect.x = x;
    this.src_rect.y = y;
    this.src_rect.width = width;
    this.src_rect.height = height;
    this.applyCrop();
  }

  applyCrop(): void {
    if (!this._image) return;
    const sr = this.src_rect;
    const bw = this.bitmap.width;
    const bh = this.bitmap.height;
    if (bw === 0 || bh === 0) return;
    // 全图显示时不裁切
    if (sr.width >= bw && sr.height >= bh) return;
    // 用Phaser texture frame裁切
    const img = this._image as {
      texture?: { get?: (key: string) => unknown; add?: (key: string, sourceIndex: number, x: number, y: number, w: number, h: number) => unknown; has?: (key: string) => boolean };
      setFrame?: (key: string | unknown) => void;
      setDisplaySize?: (w: number, h: number) => void;
    };
    if (img.texture && typeof (img.texture as { has?: (k: string) => boolean }).has === 'function' && typeof img.setFrame === 'function') {
      const frameKey = `f_${sr.x}_${sr.y}_${sr.width}_${sr.height}`;
      const tex = img.texture as { has: (k: string) => boolean; add: (k: string, s: number, x: number, y: number, w: number, h: number) => unknown };
      if (!tex.has(frameKey)) {
        try { tex.add(frameKey, 0, sr.x, sr.y, sr.width, sr.height); } catch { /* exists */ }
      }
      try { img.setFrame(frameKey); } catch { /* skip */ }
      return;
    }
    // fallback
    if (typeof (img as { setDisplaySize?: (w: number, h: number) => void }).setDisplaySize === 'function') {
      (img as { setDisplaySize: (w: number, h: number) => void }).setDisplaySize(sr.width, sr.height);
    }
  }

  applyPosition(): void {
    if (!this._image) return;
    const img = this._image as { setPosition: (x: number, y: number) => void; x?: number; y?: number };
    img.setPosition(this.x, this.y);
  }

  applyOrigin(): void {
    if (!this._image) return;
    const img = this._image as { setOrigin: (ox: number, oy: number) => void };
    const w = this.src_rect.width || this.bitmap.width;
    const h = this.src_rect.height || this.bitmap.height;
    img.setOrigin(this.ox / w, this.oy / h);
  }

  applyScale(): void {
    if (!this._image) return;
    const img = this._image as { setScale: (x: number, y: number) => void; scaleX?: number; scaleY?: number };
    img.setScale(this.zoom_x, this.zoom_y);
  }

  applyAngle(): void {
    if (!this._image) return;
    const img = this._image as { setAngle: (angle: number) => void };
    img.setAngle(this.angle);
  }

  applyMirror(): void {
    if (!this._image) return;
    const img = this._image as { setFlipX: (flip: boolean) => void };
    img.setFlipX(this.mirror);
  }

  applyVisibility(): void {
    if (!this._image) return;
    const alpha = this.opacity / 255;
    const img = this._image as { setAlpha: (a: number) => void; setVisible: (v: boolean) => void; alpha?: number; visible?: boolean };
    img.setAlpha(alpha);
    img.setVisible(this.visible && this.opacity > 0);
  }

  applyDepth(): void {
    if (!this._image) return;
    const img = this._image as { setDepth: (z: number) => void; depth?: number };
    img.setDepth(this._z);
  }

  applyTint(): void {
    if (!this._image) return;
    if (this.color.a === 0) return;
    const img = this._image as { setTint: (color: number) => void };
    const { r, g, b } = this.color;
    const tint = (r << 16) | (g << 8) | b;
    img.setTint(tint);
  }

  flash(color: string, duration: number): void {
    this.flashColor = color;
    this.flashDuration = duration;
  }

  update(): void {
    if (this.flashDuration > 0) this.flashDuration--;
  }

  dispose(): void {
    if (this._image && typeof (this._image as { destroy?: () => void }).destroy === 'function') {
      (this._image as { destroy: () => void }).destroy();
    }
    this._image = undefined;
    if (this.viewport) this.viewport.remove(this);
  }
}
