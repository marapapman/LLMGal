import { Bitmap } from './Bitmap';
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

export class Sprite {
  bitmap: Bitmap;
  viewport?: Viewport;
  x = 0;
  y = 0;
  private _z = 0;
  ox = 0;
  oy = 0;
  zoom_x = 1;
  zoom_y = 1;
  angle = 0;
  mirror = false;
  opacity = 255;
  bush_depth = 0;
  color: ColorFilter = { r: 0, g: 0, b: 0, a: 0 };
  tone: ToneFilter = { r: 0, g: 0, b: 0, gray: 0 };
  visible = true;
  flashDuration = 0;
  flashColor = '#FFFFFF';
  private _image: unknown;

  constructor(scene: unknown, bitmap: Bitmap, viewport?: Viewport) {
    this.bitmap = bitmap;
    this.viewport = viewport;
    this._image = (scene as { add: { image: (x: number, y: number, key?: string) => unknown } }).add.image(0, 0);
    if (viewport) viewport.add(this);
    this.applyAll();
  }

  get z(): number {
    return this._z;
  }

  set z(value: number) {
    this._z = value;
    this.applyDepth();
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
  }

  applyPosition(): void {
    if (!this._image) return;
    const img = this._image as { setPosition: (x: number, y: number) => void; x?: number; y?: number };
    img.setPosition(this.x, this.y);
  }

  applyOrigin(): void {
    if (!this._image) return;
    const img = this._image as { setOrigin: (ox: number, oy: number) => void };
    img.setOrigin(this.ox / this.bitmap.width, this.oy / this.bitmap.height);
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
