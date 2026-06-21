export interface AudioFile {
  name: string;
  volume: number;
  pitch: number;
}

export class Game_System {
  public mapInterpreter: { running(): boolean } | null = null;
  public battleInterpreter: unknown = null;

  public timer = 0;
  public timerWorking = false;
  public saveDisabled = false;
  public menuDisabled = false;
  public encounterDisabled = false;
  public messagePosition = 2;
  public messageFrame = 0;
  public saveCount = 0;
  public magicNumber = 0;
  public outputText = '';

  private _playingBgm: AudioFile | null = null;
  private _memorizedBgm: AudioFile | null = null;

  public frameCount = 0;

  bgmPlay(bgm: AudioFile | null): void {
    if (bgm != null && bgm.name !== '') {
      this._playingBgm = bgm;
    } else {
      this._playingBgm = null;
    }
  }

  bgmMemorize(): void {
    this._memorizedBgm = this._playingBgm;
  }

  bgmRestore(): void {
    this.bgmPlay(this._memorizedBgm);
  }

  get playingBgm(): AudioFile | null {
    return this._playingBgm;
  }

  startTimer(seconds: number): void {
    this.timer = Math.max(0, Math.floor(seconds));
    this.timerWorking = true;
  }

  isTimerWorking(): boolean {
    return this.timerWorking && this.timer > 0;
  }

  update(): void {
    if (this.timerWorking && this.timer > 0) {
      this.timer -= 1;
    }
    this.frameCount += 1;
  }
}
