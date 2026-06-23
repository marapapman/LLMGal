import { Scene } from '../Scene';
import { Input } from '../../rgss/Input';
import { Scene_Map } from '../Scene_Map';
import type { Game_Party } from '../../data/Game_Party';
import type { Game_Actors } from '../../data/Game_Actors';
import type { SceneRegistry } from '../scene-registry';
import { WindowCommand } from '../../rgss/window/WindowCommand';
import * as save from '../../shell/save';

const SAVE_COMMANDS = ['存档 1', '存档 2', '存档 3'];

export class Scene_Save extends Scene {
  static readonly sceneName = 'Scene_Save';

  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private _commandWindow?: WindowCommand;

  constructor(input: Input, registry: SceneRegistry, _party: Game_Party, _actors: Game_Actors, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._registry = registry;
  }

  get commandWindow(): WindowCommand {
    if (!this._commandWindow) {
      throw new Error('command window has not been created');
    }
    return this._commandWindow;
  }

  start(): void {
    this._commandWindow = new WindowCommand(160, 120, 320, 192, SAVE_COMMANDS);
    if (this.phaserScene) {
      this._commandWindow.bindScene(this.phaserScene);
    }
  }

  update(): void {
    this._input.update();
    this._commandWindow?.update();

    if (this._input.trigger('B')) {
      this._returnToMap();
      return;
    }

    if (this._input.trigger('C')) {
      const slot = (this._commandWindow?.index ?? 0) + 1;
      save.saveGame(slot);
      this._returnToMap();
    }
  }

  dispose(): void {
    this._commandWindow?.dispose();
    this._commandWindow = undefined;
  }

  private _returnToMap(): void {
    const g = globalThis as unknown as Record<string, { mapId: number; x: number; y: number }>;
    this._registry.$scene = new Scene_Map(
      this._registry.graphics,
      g.__game_map.mapId,
      g.__game_player.x,
      g.__game_player.y,
      this.phaserScene,
      this._registry,
    );
  }
}
