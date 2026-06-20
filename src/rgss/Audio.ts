export interface SoundInstance {
  play(): void;
  stop(): void;
  fadeOut(duration: number): void;
}

export interface SoundManager {
  add(key: string, config?: object): SoundInstance;
}

export class Audio {
  private manager: SoundManager;
  private bgm: SoundInstance | null = null;
  private bgs: SoundInstance | null = null;
  private me: SoundInstance | null = null;
  private se: SoundInstance | null = null;

  constructor(manager: SoundManager) {
    this.manager = manager;
  }

  bgm_play(name: string, volume = 100, pitch = 100): void {
    this.bgm_stop();
    this.bgm = this.manager.add(name, {
      loop: true,
      volume: volume / 100,
      rate: pitch / 100,
    });
    this.bgm.play();
  }

  bgm_stop(): void {
    if (this.bgm) {
      this.bgm.stop();
      this.bgm = null;
    }
  }

  bgm_fade(time: number): void {
    if (this.bgm) {
      this.bgm.fadeOut(time);
      this.bgm = null;
    }
  }

  bgs_play(name: string, volume = 100, pitch = 100): void {
    this.bgs_stop();
    this.bgs = this.manager.add(name, {
      loop: true,
      volume: volume / 100,
      rate: pitch / 100,
    });
    this.bgs.play();
  }

  bgs_stop(): void {
    if (this.bgs) {
      this.bgs.stop();
      this.bgs = null;
    }
  }

  bgs_fade(time: number): void {
    if (this.bgs) {
      this.bgs.fadeOut(time);
      this.bgs = null;
    }
  }

  me_play(name: string, volume = 100, pitch = 100): void {
    this.me_stop();
    this.me = this.manager.add(name, {
      loop: false,
      volume: volume / 100,
      rate: pitch / 100,
    });
    this.me.play();
  }

  me_stop(): void {
    if (this.me) {
      this.me.stop();
      this.me = null;
    }
  }

  se_play(name: string, volume = 100, pitch = 100): void {
    this.se = this.manager.add(name, {
      loop: false,
      volume: volume / 100,
      rate: pitch / 100,
    });
    this.se.play();
  }

  se_stop(): void {
    if (this.se) {
      this.se.stop();
      this.se = null;
    }
  }
}
