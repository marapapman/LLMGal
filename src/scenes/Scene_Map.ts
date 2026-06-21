import { Scene } from './Scene';
import { Graphics } from '../rgss/Graphics';
import { Spriteset_Map } from '../systems/Spriteset_Map';
import { Interpreter } from '../systems/Interpreter';
import {
  $game_map,
  $game_player,
  $game_system,
  $game_temp,
  $input,
  type EventCommand,
} from '../shell/globals';

export class Scene_Map extends Scene {
  private readonly _graphics: Graphics;
  private readonly _mapId: number;
  private readonly _startX: number;
  private readonly _startY: number;
  private _spriteset?: Spriteset_Map;
  private _interpreter?: Interpreter;

  constructor(graphics: Graphics, mapId: number, startX = 0, startY = 0, phaserScene?: unknown) {
    super(phaserScene);
    this._graphics = graphics;
    this._mapId = mapId;
    this._startX = startX;
    this._startY = startY;
  }

  get spriteset(): Spriteset_Map {
    if (this._spriteset == null) {
      throw new Error('spriteset has not been created');
    }
    return this._spriteset;
  }

  start(): void {
    $game_map.setup(this._mapId);
    $game_player.moveto(this._startX, this._startY);
    $game_player.refresh();
    this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
    this._interpreter = new Interpreter();
    $game_system.mapInterpreter = this._interpreter;
  }

  update(): void {
    this._graphics.update();
    $input.update();
    $game_map.update();
    $game_player.update();
    this._setupStartingEvent();
    this._interpreter?.update();
    this._spriteset?.update();
    this._handleTransfer();
    this._handleMenu();
  }

  dispose(): void {
    this._spriteset?.dispose();
    this._spriteset = undefined;
    this._interpreter = undefined;
  }

  private _setupStartingEvent(): void {
    if (this._interpreter == null || this._interpreter.running()) {
      return;
    }
    for (const event of $game_map.events.values()) {
      if (event.starting) {
        if (event.trigger < 3) {
          event.clearStarting();
          event.lock();
        }
        this._interpreter.setup(
          event.list as EventCommand[],
          event.id,
        );
        return;
      }
    }
  }

  private _handleTransfer(): void {
    if (!$game_temp.playerTransferring) {
      return;
    }
    $game_player.performTransfer();
    this._spriteset?.dispose();
    this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
  }

  private _handleMenu(): void {
    const interpreter = $game_system.mapInterpreter;
    if (
      $input.trigger('B') &&
      (interpreter == null || !interpreter.running()) &&
      !$game_system.menuDisabled
    ) {
      $game_temp.menuCalling = true;
      $game_temp.menuBeep = true;
    }
  }
}
