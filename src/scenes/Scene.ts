export abstract class Scene {
  protected readonly phaserScene?: unknown;

  constructor(phaserScene?: unknown) {
    this.phaserScene = phaserScene;
  }

  get scene(): unknown {
    return this.phaserScene;
  }

  get sceneName(): string {
    const constructor = this.constructor as {
      readonly name: string;
      readonly sceneName?: string;
    };
    return constructor.sceneName ?? constructor.name;
  }

  abstract start(): void;
  abstract update(): void;
  abstract dispose(): void;
}
