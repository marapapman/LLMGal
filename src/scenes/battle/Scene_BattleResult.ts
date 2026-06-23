import { Scene } from '../Scene';
import { Graphics } from '../../rgss/Graphics';
import type { Game_Troop } from '../../data/battle/Game_Troop';
import type { Game_Party } from '../../data/Game_Party';
import { applyResult } from '../../systems/battle/result';

export class Scene_BattleResult extends Scene {
  static readonly sceneName = 'Scene_BattleResult';

  private readonly _graphics: Graphics;
  private readonly _troop: Game_Troop;
  private readonly _party: Game_Party;
  private readonly _returnScene: Scene | null;

  constructor(
    graphics: Graphics,
    troop: Game_Troop,
    party: Game_Party,
    returnScene: Scene | null = null,
    phaserScene?: unknown,
  ) {
    super(phaserScene);
    this._graphics = graphics;
    this._troop = troop;
    this._party = party;
    this._returnScene = returnScene;
  }

  start(): void {
    applyResult(this._troop, this._party);
  }

  update(): void {
    this._graphics.update();
  }

  dispose(): void {
    // Result resources are handled by the registry switch.
  }

  get returnScene(): Scene | null {
    return this._returnScene;
  }
}
