import { Scene } from './Scene';

export class Scene_Scroll extends Scene {
  static readonly sceneName = 'Scene_Scroll';

  constructor(
    private readonly _endingId = 0,
    phaserScene?: unknown,
  ) {
    super(phaserScene);
  }

  get endingId(): number {
    return this._endingId;
  }

  start(): void {
    // Scroll/credits scene placeholder.
  }

  update(): void {
    // Scroll/credits update placeholder.
  }

  dispose(): void {
    // Scroll/credits cleanup placeholder.
  }
}
