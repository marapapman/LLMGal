import { Tone } from '@rgss/Tone';
import { Color } from '@rgss/Color';
import { Game_Temp } from './Game_Temp';
import { Game_Picture } from './Game_Picture';

export class Game_Screen {
  public tone: Tone;
  public toneDuration = 0;
  public flashColor: Color;
  public flashDuration = 0;
  public shake = 0;
  public shakeDuration = 0;
  public pictures: Game_Picture[];
  public weatherType = 0;
  public weatherMax = 0.0;

  private _toneTarget: Tone;
  private _shakePower = 0;
  private _shakeSpeed = 0;
  private _shakeDirection = 1;
  private _weatherTypeTarget = 0;
  private _weatherMaxTarget = 0.0;
  private _weatherDuration = 0;
  private _gameTemp: Game_Temp;

  constructor(gameTemp?: Game_Temp) {
    this._gameTemp = gameTemp ?? new Game_Temp();
    this.tone = new Tone(0, 0, 0, 0);
    this._toneTarget = new Tone(0, 0, 0, 0);
    this.flashColor = new Color(0, 0, 0, 0);
    this.pictures = [null as unknown as Game_Picture];
    for (let i = 1; i <= 100; i++) {
      this.pictures.push(new Game_Picture(i));
    }
  }

  startToneChange(tone: Tone, duration: number): void {
    this._toneTarget = tone.clone();
    this.toneDuration = duration;
    if (this.toneDuration === 0) {
      this.tone = this._toneTarget.clone();
    }
  }

  startFlash(color: Color, duration: number): void {
    this.flashColor = color.clone();
    this.flashDuration = duration;
  }

  startShake(power: number, speed: number, duration: number): void {
    this._shakePower = power;
    this._shakeSpeed = speed;
    this.shakeDuration = duration;
  }

  weather(type: number, power: number, duration: number): void {
    this._weatherTypeTarget = type;
    if (this._weatherTypeTarget !== 0) {
      this.weatherType = this._weatherTypeTarget;
    }
    if (this._weatherTypeTarget === 0) {
      this._weatherMaxTarget = 0.0;
    } else {
      this._weatherMaxTarget = (power + 1) * 4.0;
    }
    this._weatherDuration = duration;
    if (this._weatherDuration === 0) {
      this.weatherType = this._weatherTypeTarget;
      this.weatherMax = this._weatherMaxTarget;
    }
  }

  update(): void {
    if (this.toneDuration >= 1) {
      const d = this.toneDuration;
      this.tone.red = Math.trunc((this.tone.red * (d - 1) + this._toneTarget.red) / d);
      this.tone.green = Math.trunc((this.tone.green * (d - 1) + this._toneTarget.green) / d);
      this.tone.blue = Math.trunc((this.tone.blue * (d - 1) + this._toneTarget.blue) / d);
      this.tone.gray = Math.trunc((this.tone.gray * (d - 1) + this._toneTarget.gray) / d);
      this.toneDuration -= 1;
    }

    if (this.flashDuration >= 1) {
      const d = this.flashDuration;
      this.flashColor.alpha = Math.trunc(this.flashColor.alpha * (d - 1) / d);
      this.flashDuration -= 1;
    }

    if (this.shakeDuration >= 1 || this.shake !== 0) {
      const delta = (this._shakePower * this._shakeSpeed * this._shakeDirection) / 10.0;
      if (this.shakeDuration <= 1 && this.shake * (this.shake + delta) < 0) {
        this.shake = 0;
      } else {
        this.shake += delta;
      }
      if (this.shake > this._shakePower * 2) {
        this._shakeDirection = -1;
      }
      if (this.shake < -this._shakePower * 2) {
        this._shakeDirection = 1;
      }
      if (this.shakeDuration >= 1) {
        this.shakeDuration -= 1;
      }
    }

    if (this._weatherDuration >= 1) {
      const d = this._weatherDuration;
      this.weatherMax = (this.weatherMax * (d - 1) + this._weatherMaxTarget) / d;
      this._weatherDuration -= 1;
      if (this._weatherDuration === 0) {
        this.weatherType = this._weatherTypeTarget;
      }
    }

    if (this._gameTemp.inBattle) {
      for (let i = 51; i <= 100; i++) {
        this.pictures[i].update();
      }
    } else {
      for (let i = 1; i <= 50; i++) {
        this.pictures[i].update();
      }
    }
  }
}
