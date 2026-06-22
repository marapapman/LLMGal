import { Scene } from './Scene';
import { Graphics } from '../rgss/Graphics';
import { Input } from '../rgss/Input';

declare global {
  var __scene_registry: SceneRegistry | undefined;
  var __current_scene_name: string | null | undefined;
}

export class SceneRegistry {
  private readonly _graphics: Graphics;
  private readonly _input: Input;
  private _current: Scene | null = null;
  private _pending: Scene | null | undefined = undefined;

  constructor(graphics: Graphics, input: Input) {
    this._graphics = graphics;
    this._input = input;
    this._syncDebugSnapshot();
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
    this._graphics.update();

    if (this._pending !== undefined) {
      this._switchTo(this._pending);
      this._pending = undefined;
    }

    this._current?.update();

    if (this._pending !== undefined) {
      this._switchTo(this._pending);
      this._pending = undefined;
    }

  }

  private _switchTo(scene: Scene | null): void {
    this._graphics.freeze();
    this._current?.dispose();
    this._current = scene;
    this._syncDebugSnapshot();
    this._input.clear();
    this._current?.start();
    this._graphics.transition(10);
  }

  private _syncDebugSnapshot(): void {
    globalThis.__scene_registry = this;
    globalThis.__current_scene_name = this._current?.sceneName ?? null;
  }
}

export const sceneManager = new SceneRegistry(new Graphics(), new Input());
