import { Scene } from '../Scene';
import { Input } from '../../rgss/Input';
import type { Game_Party } from '../../data/Game_Party';
import type { Game_Actors } from '../../data/Game_Actors';
import type { Game_Task } from '../../data/Game_Task';
import type { SceneRegistry } from '../scene-registry';
import { Scene_Menu } from './Scene_Menu';
import { Window_Status } from '../../rgss/window/Window_Status';

export class Scene_Status extends Scene {
  static readonly sceneName = 'Scene_Status';

  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private readonly _task?: Game_Task;
  private _statusWindow?: Window_Status;

  constructor(
    input: Input,
    registry: SceneRegistry,
    party: Game_Party,
    actors: Game_Actors,
    phaserScene?: unknown,
    task?: Game_Task,
  ) {
    super(phaserScene);
    this._input = input;
    this._registry = registry;
    this._party = party;
    this._actors = actors;
    this._task = task;
  }

  get statusWindow(): Window_Status {
    if (!this._statusWindow) {
      throw new Error('status window has not been created');
    }
    return this._statusWindow;
  }

  start(): void {
    const actor = this._party.actors[0] ?? this._defaultActor();
    this._statusWindow = new Window_Status(0, 0, 640, 480, actor, this._task);
    if (this.phaserScene) {
      this._statusWindow.bindScene(this.phaserScene);
    }
  }

  update(): void {
    this._input.update();
    this._statusWindow?.update();

    if (this._input.trigger('B')) {
      this._registry.$scene = new Scene_Menu(this._input, this._registry, this._party, this._actors, this.phaserScene);
    }
  }

  dispose(): void {
    this._statusWindow?.dispose();
    this._statusWindow = undefined;
  }

  private _defaultActor(): import('../../data/Game_Actor').Game_Actor {
    const actor = this._actors.get(1);
    if (!actor) {
      throw new Error('no default actor available');
    }
    return actor;
  }
}
