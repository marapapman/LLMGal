import { Scene } from './Scene';
import { Input } from '../rgss/Input';
import { Game_System } from '../data/Game_System';
import { Game_Party } from '../data/Game_Party';
import { Game_Actors } from '../data/Game_Actors';
import { SceneRegistry } from './scene-registry';
import { Scene_Map } from './Scene_Map';
import systemJson from '../../public/data/System.json';

const REQUIRED_ATTR_SUM = 80;

export class Window_Create {
  index = 0;
  phase = 1;
  gender = 0;
  base_attr = [20, 20, 20, 20];
  name = '';

  get attr_sum(): number {
    return this.base_attr.reduce((sum, value) => sum + value, 0);
  }

  update(): void {
    // Visual refresh would happen here.
  }
}

export class Scene_Create extends Scene {
  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private readonly _registry: SceneRegistry;
  private _createWindow?: Window_Create;

  constructor(input: Input, system: Game_System, party: Game_Party, actors: Game_Actors, registry: SceneRegistry, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._system = system;
    this._party = party;
    this._actors = actors;
    this._registry = registry;
  }

  get createWindow(): Window_Create {
    if (!this._createWindow) {
      throw new Error('create window has not been created');
    }
    return this._createWindow;
  }

  start(): void {
    this._createWindow = new Window_Create();
    this._createWindow.index = 0;
  }

  update(): void {
    this._createWindow?.update();
    if (!this._input.trigger('C') || !this._createWindow) {
      return;
    }

    if (this._createWindow.phase === 1 && this._createWindow.index === 3) {
      this._createWindow.phase = 2;
      this._createWindow.index = 0;
      return;
    }

    if (this._createWindow.phase === 2 && this._createWindow.index === 4) {
      this.completeCreate();
    }
  }

  private completeCreate(): void {
    const window = this._createWindow!;
    if (window.attr_sum !== REQUIRED_ATTR_SUM) {
      return;
    }
    const actor = this._actors.get(1);
    if (!actor) {
      return;
    }
    actor.name = window.name;
    this._party.addActor(1);
    this._system.bgmPlay(null);
    const sys = systemJson as Record<string, unknown>;
    const startMapId = (sys.start_map_id as number) ?? 1;
    const startX = (sys.start_x as number) ?? 0;
    const startY = (sys.start_y as number) ?? 0;
    this._registry.$scene = new Scene_Map(this._registry.graphics, startMapId, startX, startY, this.phaserScene);
  }

  dispose(): void {
    this._createWindow = undefined;
  }
}
