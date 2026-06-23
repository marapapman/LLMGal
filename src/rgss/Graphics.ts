export class Graphics {
  private _frameCount = 0;
  private _frameRate = 40;
  private frozen = false;
  private transitionFrames = 0;
  private transitionDuration = 0;
  private waitTarget = -1;

  private _fadeLevel = 1;
  private fadeTarget = 1;
  private fadeSpeed = 0;
  private fadeRemaining = 0;

  get frame_count(): number {
    return this._frameCount;
  }

  get frame_rate(): number {
    return this._frameRate;
  }

  set frame_rate(value: number) {
    this._frameRate = Math.max(1, Math.floor(Number(value) || 1));
  }

  get fadeLevel(): number {
    return this._fadeLevel;
  }

  update(): void {
    this._frameCount++;

    if (this.transitionFrames > 0) {
      this.transitionFrames--;
    }

    if (this.fadeRemaining > 0) {
      this._fadeLevel += this.fadeSpeed;
      this.fadeRemaining--;
      if (this.fadeRemaining === 0) {
        this._fadeLevel = this.fadeTarget;
        this.fadeSpeed = 0;
      }
    }
  }

  freeze(): void {
    this.frozen = true;
  }

  transition(duration: number, _filename?: string, _vague?: number): void {
    if (!this.frozen) return;
    this.transitionDuration = Math.max(0, duration);
    this.transitionFrames = this.transitionDuration;
    this.frozen = false;
  }

  isTransitioning(): boolean {
    return this.transitionFrames > 0;
  }

  frame_reset(): void {
    this._frameCount = 0;
  }

  wait(duration: number): boolean {
    if (duration <= 0) return true;
    if (this.waitTarget < 0) {
      this.waitTarget = this._frameCount + duration;
    }
    return this._frameCount >= this.waitTarget;
  }

  fadein(duration: number): void {
    if (duration <= 0) {
      this._fadeLevel = 1;
      this.fadeSpeed = 0;
      this.fadeRemaining = 0;
      return;
    }
    this.fadeTarget = 1;
    this.fadeSpeed = (1 - this._fadeLevel) / duration;
    this.fadeRemaining = duration;
  }

  fadeout(duration: number): void {
    if (duration <= 0) {
      this._fadeLevel = 0;
      this.fadeSpeed = 0;
      this.fadeRemaining = 0;
      return;
    }
    this.fadeTarget = 0;
    this.fadeSpeed = (0 - this._fadeLevel) / duration;
    this.fadeRemaining = duration;
  }
}
