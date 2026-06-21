export class Sprite_Battler {
  x = 0;
  y = 0;
  visible = true;
  opacity = 1;
  private _blink = false;

  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  blink(): void {
    this._blink = true;
  }

  stopBlink(): void {
    this._blink = false;
    this.opacity = 1;
  }

  update(): void {
    if (this._blink) {
      this.opacity = this.opacity === 1 ? 0.5 : 1;
    }
  }
}
