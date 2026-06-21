import { Scene } from './Scene';
import { Graphics } from '../rgss/Graphics';
import { Input } from '../rgss/Input';
import { Scene_Menu } from './menu/Scene_Menu';
import { $game_temp, $game_party, $game_actors } from '../shell/globals';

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

    if ($game_temp?.menuCalling && !(this._current instanceof Scene_Menu)) {
      $game_temp.menuCalling = false;
      this._switchTo(new Scene_Menu(this._input, this, $game_party, $game_actors, this._current?.scene));
    }
  }

  private _switchTo(scene: Scene | null): void {
    this._graphics.freeze();
    this._current?.dispose();
    this._current = scene;
    this._input.clear();
    this._current?.start();
    this._graphics.transition(10);
  }
}

export const sceneManager = new SceneRegistry(new Graphics(), new Input());
