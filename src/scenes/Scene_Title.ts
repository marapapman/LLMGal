import { Scene } from './Scene';
import { WindowCommand } from '../rgss/window/WindowCommand';
import { Sprite } from '../rgss/Sprite';
import { Bitmap } from '../rgss/Bitmap';
import { Input } from '../rgss/Input';
import { Game_System, type AudioFile } from '../data/Game_System';
import { Game_Party } from '../data/Game_Party';
import { Game_Actors } from '../data/Game_Actors';
import systemJson from '../../public/data/System.json';
import { Scene_Begin } from './Scene_Begin';
import { SceneRegistry } from './scene-registry';
import { Scene_Map } from './Scene_Map';
import * as save from '../shell/save';

const TITLE_COMMANDS = ['新游戏', '继续', '退出'];

export class Scene_Title extends Scene {
  static readonly sceneName = 'Scene_Title';

  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private readonly _titleName: string;
  private readonly _titleBgm: AudioFile;
  private _commandWindow?: WindowCommand;
  private _sprite?: Sprite;

  constructor(input: Input, system: Game_System, registry: SceneRegistry, party: Game_Party, actors: Game_Actors, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._system = system;
    this._registry = registry;
    this._party = party;
    this._actors = actors;
    this._titleName = (systemJson as { title_name?: string }).title_name ?? '';
    this._titleBgm = (systemJson as { title_bgm?: AudioFile }).title_bgm ?? { name: '', volume: 100, pitch: 100 };
  }

  get commandWindow(): WindowCommand {
    if (!this._commandWindow) {
      throw new Error('command window has not been created');
    }
    return this._commandWindow;
  }

  start(): void {
    if (this.phaserScene) {
      const titleBitmap = new Bitmap(this._titleName, this.phaserScene);
      this._sprite = new Sprite(this.phaserScene, titleBitmap);
    }
    this._commandWindow = new WindowCommand(224, 288, 192, 128, TITLE_COMMANDS);
    if (this.phaserScene) {
      this._commandWindow.bindScene(this.phaserScene);
    }
    if (!save.hasSave(1)) {
      this._commandWindow.disable_item(1);
    }
    this._system.bgmPlay(this._titleBgm);
  }

  update(): void {
    this._input.update();
    this._commandWindow?.update();
    if (this._input.trigger('C')) {
      switch (this._commandWindow?.index) {
        case 0:
          this._registry.$scene = new Scene_Begin(this._input, this._system, this._registry, this._party, this._actors, this.phaserScene);
          break;
        case 1:
          if (save.hasSave(1)) {
            save.loadGame(1);
            const g = globalThis as unknown as Record<string, { mapId: number; x: number; y: number; direction: number }>;
            this._registry.$scene = new Scene_Map(
              this._registry.graphics,
              g.__game_map.mapId,
              g.__game_player.x,
              g.__game_player.y,
              this.phaserScene,
              this._registry,
            );
          }
          break;
        case 2:
          this._registry.$scene = null;
          break;
      }
    }
  }

  dispose(): void {
    this._commandWindow?.dispose();
    this._sprite?.dispose();
  }
}
