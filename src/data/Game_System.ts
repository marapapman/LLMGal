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

  toJSON(): unknown {
    return {
      timer: this.timer,
      timerWorking: this.timerWorking,
      saveDisabled: this.saveDisabled,
      menuDisabled: this.menuDisabled,
      encounterDisabled: this.encounterDisabled,
      messagePosition: this.messagePosition,
      messageFrame: this.messageFrame,
      saveCount: this.saveCount,
      magicNumber: this.magicNumber,
      outputText: this.outputText,
      playingBgm: this._playingBgm,
      memorizedBgm: this._memorizedBgm,
      frameCount: this.frameCount,
    };
  }

  restore(data: unknown): void {
    const record = data as Record<string, unknown>;
    this.timer = (record.timer as number) ?? this.timer;
    this.timerWorking = (record.timerWorking as boolean) ?? this.timerWorking;
    this.saveDisabled = (record.saveDisabled as boolean) ?? this.saveDisabled;
    this.menuDisabled = (record.menuDisabled as boolean) ?? this.menuDisabled;
    this.encounterDisabled = (record.encounterDisabled as boolean) ?? this.encounterDisabled;
    this.messagePosition = (record.messagePosition as number) ?? this.messagePosition;
    this.messageFrame = (record.messageFrame as number) ?? this.messageFrame;
    this.saveCount = (record.saveCount as number) ?? this.saveCount;
    this.magicNumber = (record.magicNumber as number) ?? this.magicNumber;
    this.outputText = (record.outputText as string) ?? this.outputText;
    this._playingBgm = (record.playingBgm as AudioFile | null) ?? this._playingBgm;
    this._memorizedBgm = (record.memorizedBgm as AudioFile | null) ?? this._memorizedBgm;
    this.frameCount = (record.frameCount as number) ?? this.frameCount;
  }

  update(): void {
    if (this.timerWorking && this.timer > 0) {
      this.timer -= 1;
    }
    this.frameCount += 1;
  }
}
