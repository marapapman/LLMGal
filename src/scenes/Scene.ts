export abstract class Scene {
  protected readonly phaserScene?: unknown;

  constructor(phaserScene?: unknown) {
    this.phaserScene = phaserScene;
  }

  get scene(): unknown {
    return this.phaserScene;
  }

  abstract start(): void;
  abstract update(): void;
  abstract dispose(): void;
}
