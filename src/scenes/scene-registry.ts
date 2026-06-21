import { Scene } from './Scene';
import { Graphics } from '../rgss/Graphics';
import { Input } from '../rgss/Input';

export class SceneRegistry {
  private readonly _graphics: Graphics;
  private readonly _input: Input;
  private _current: Scene | null = null;
  private _pending: Scene | null | undefined = undefined;

  constructor(graphics: Graphics, input: Input) {
    this._graphics = graphics;
    this._input = input;
  }

  get graphics(): Graphics {
    return this._graphics;
  }

  get $scene(): Scene | null {
    return this._current;
  }

  set $scene(scene: Scene | null) {
    this._pending = scene;
  }

  tick(): void {
    if (this._pending !== undefined) {
      this._graphics.freeze();
      this._current?.dispose();
      this._current = this._pending;
      this._pending = undefined;
      this._current?.start();
      this._graphics.transition(10);
      this._input.clear();
    }
    this._graphics.update();
    this._input.update();
    this._current?.update();
  }
}

export const sceneManager = new SceneRegistry(new Graphics(), new Input());
