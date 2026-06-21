import { Tone } from '@rgss/Tone';

export class Game_Picture {
  public number: number;
  public name = '';
  public origin = 0;
  public x = 0;
  public y = 0;
  public zoomX = 100;
  public zoomY = 100;
  public opacity = 255;
  public blendType = 1;
  public tone = new Tone(0, 0, 0, 0);
  public angle = 0;

  private _duration = 0;
  private _targetX = 0;
  private _targetY = 0;
  private _targetZoomX = 100;
  private _targetZoomY = 100;
  private _targetOpacity = 255;
  private _toneTarget = new Tone(0, 0, 0, 0);
  private _toneDuration = 0;
  private _rotateSpeed = 0;

  constructor(number: number) {
    this.number = number;
  }

  show(
    name: string,
    origin: number,
    x: number,
    y: number,
    zoomX: number,
    zoomY: number,
    opacity: number,
    blendType: number,
  ): void {
    this.name = name;
    this.origin = origin;
    this.x = x;
    this.y = y;
    this.zoomX = zoomX;
    this.zoomY = zoomY;
    this.opacity = opacity;
    this.blendType = blendType;

    this._duration = 0;
    this._targetX = x;
    this._targetY = y;
    this._targetZoomX = zoomX;
    this._targetZoomY = zoomY;
    this._targetOpacity = opacity;

    this.tone = new Tone(0, 0, 0, 0);
    this._toneTarget = new Tone(0, 0, 0, 0);
    this._toneDuration = 0;

    this.angle = 0;
    this._rotateSpeed = 0;
  }

  move(
    duration: number,
    origin: number,
    x: number,
    y: number,
    zoomX: number,
    zoomY: number,
    opacity: number,
    blendType: number,
  ): void {
    this._duration = duration;
    this.origin = origin;
    this._targetX = x;
    this._targetY = y;
    this._targetZoomX = zoomX;
    this._targetZoomY = zoomY;
    this._targetOpacity = opacity;
    this.blendType = blendType;
  }

  rotate(speed: number): void {
    this._rotateSpeed = speed;
  }

  startToneChange(tone: Tone, duration: number): void {
    this._toneTarget = tone.clone();
    this._toneDuration = duration;
    if (this._toneDuration === 0) {
      this.tone = this._toneTarget.clone();
    }
  }

  erase(): void {
    this.name = '';
  }

  update(): void {
    if (this._duration >= 1) {
      const d = this._duration;
      this.x = Math.trunc((this.x * (d - 1) + this._targetX) / d);
      this.y = Math.trunc((this.y * (d - 1) + this._targetY) / d);
      this.zoomX = (this.zoomX * (d - 1) + this._targetZoomX) / d;
      this.zoomY = (this.zoomY * (d - 1) + this._targetZoomY) / d;
      this.opacity = (this.opacity * (d - 1) + this._targetOpacity) / d;
      this._duration -= 1;
    }

    if (this._toneDuration >= 1) {
      const d = this._toneDuration;
      this.tone.red = Math.trunc((this.tone.red * (d - 1) + this._toneTarget.red) / d);
      this.tone.green = Math.trunc((this.tone.green * (d - 1) + this._toneTarget.green) / d);
      this.tone.blue = Math.trunc((this.tone.blue * (d - 1) + this._toneTarget.blue) / d);
      this.tone.gray = Math.trunc((this.tone.gray * (d - 1) + this._toneTarget.gray) / d);
      this._toneDuration -= 1;
    }

    if (this._rotateSpeed !== 0) {
      this.angle += this._rotateSpeed / 2.0;
      while (this.angle < 0) {
        this.angle += 360;
      }
      this.angle %= 360;
    }
  }
}
