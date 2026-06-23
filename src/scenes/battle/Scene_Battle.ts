import { Scene } from '../Scene';
import { Graphics } from '../../rgss/Graphics';
import type { Input } from '../../rgss/Input';
import { SceneRegistry } from '../scene-registry';
import { Game_Enemy } from '../../data/battle/Game_Enemy';
import { Game_Troop } from '../../data/battle/Game_Troop';
import type { Game_Battler } from '../../data/battle/Game_Battler';
import { executeAction, type ActionKind } from '../../systems/battle/actions';
import { selectAction } from '../../systems/battle/ai';
import { StateManager } from '../../systems/battle/states';
import { WindowHelp } from '../../rgss/window/WindowHelp';
import { Window_BattleCommand } from './Window_BattleCommand';
import { Window_BattleStatus } from './Window_BattleStatus';
import { Spriteset_Battle } from './Spriteset_Battle';

import { Scene_Gameover } from './Scene_Gameover';
import { Scene_Map } from '../Scene_Map';
import { $game_map, $game_party, $game_player, $game_task, $game_temp } from '../../shell/globals';
import { RPG_Enemy } from '../../data/rpg/RPG_Enemy';
import { applyResult } from '../../systems/battle/result';
import { formatRewardText } from '../reward-text';
import troopsJson from '../../../public/data/Troops.json';
import enemiesJson from '../../../public/data/Enemies.json';

type BattlePhase =
  | 'start'
  | 'input'
  | 'execute'
  | 'turn_end'
  | 'victory'
  | 'reward'
  | 'defeat'
  | 'escape';

export class Scene_Battle extends Scene {
  static readonly sceneName = 'Scene_Battle';

  private readonly _graphics: Graphics;
  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private readonly _troopId: number;
  private readonly _enemyTemplates: (RPG_Enemy | null)[];
  private _troop = new Game_Troop();
  private _phase: BattlePhase = 'start';
  private _commandWindow?: Window_BattleCommand;
  private _statusWindow?: Window_BattleStatus;
  private _resultWindow?: WindowHelp;
  private _spriteset?: Spriteset_Battle;
  private _turnCount = 0;
  private _pendingActions: Array<{
    battler: Game_Battler;
    target: Game_Battler;
    action: { kind: ActionKind };
  }> = [];

  constructor(
    graphics: Graphics,
    input: Input,
    registry: SceneRegistry,
    troopId: number,
    phaserScene?: unknown,
  ) {
    super(phaserScene);
    this._graphics = graphics;
    this._input = input;
    this._registry = registry;
    this._troopId = troopId;
    this._enemyTemplates = enemiesJson.map((e) =>
      e ? new RPG_Enemy(e as Record<string, unknown>) : null,
    );
  }

  get phase(): BattlePhase {
    return this._phase;
  }

  get troop(): Game_Troop {
    return this._troop;
  }

  get helpWindow(): WindowHelp | undefined {
    return this._resultWindow;
  }

  start(): void {
    this._troop = new Game_Troop(this._enemyTemplates);
    if (this._troopId === 198) {
      const wantedData = $game_task?.wantedData ?? this._enemyTemplates[198];
      if (wantedData != null) {
        this._troop.enemies = [new Game_Enemy(wantedData, 198)];
      }
    } else {
      this._troop.setup(this._troopId, troopsJson as unknown[]);
      if (this._troop.enemies.length === 0) {
        const enemyData = this._enemyTemplates[this._troopId];
        if (enemyData != null) {
          this._troop.enemies = [new Game_Enemy(enemyData, this._troopId)];
        }
      }
    }

    const partyActors = $game_party.actors;
    this._spriteset = new Spriteset_Battle(
      [...this._troop.enemies],
      [...partyActors],
    );
    this._statusWindow = new Window_BattleStatus([
      ...partyActors,
      ...this._troop.enemies,
    ]);
    this._commandWindow = new Window_BattleCommand(
      [
        '攻击',
        '防御',
        '技能',
        '物品',
        '逃跑',
      ],
      0,
      320,
      160,
      160,
    );
    this._resultWindow = new WindowHelp(0, 0, 640, 64);
    this._resultWindow.visible = false;
    if (this.phaserScene) {
      this._statusWindow.bindScene(this.phaserScene);
      this._commandWindow.bindScene(this.phaserScene);
      this._resultWindow.bindScene(this.phaserScene);
    }
    this._phase = 'input';
  }

  update(): void {
    this._graphics.update();
    this._spriteset?.update();
    this._statusWindow?.update();

    switch (this._phase) {
      case 'input':
        this._updateInput();
        break;
      case 'execute':
        this._updateExecute();
        break;
      case 'turn_end':
        this._updateTurnEnd();
        break;
      case 'victory':
        this._startVictory();
        break;
      case 'reward':
        this._updateReward();
        break;
      case 'defeat':
        this._startDefeat();
        break;
      case 'escape':
        this._startEscape();
        break;
    }

    this._input.update();
  }

  dispose(): void {
    this._commandWindow?.dispose();
    this._statusWindow?.dispose();
    this._resultWindow?.dispose();
  }

  private _updateInput(): void {
    if (this._input.trigger('UP')) {
      this._commandWindow?.moveCursor(-1);
    }
    if (this._input.trigger('DOWN')) {
      this._commandWindow?.moveCursor(1);
    }
    if (this._input.trigger('C')) {
      const index = this._commandWindow?.index ?? 0;
      switch (index) {
        case 0:
          this._queuePlayerAction('attack');
          this._phase = 'execute';
          break;
        case 1:
          this._queuePlayerAction('guard');
          this._phase = 'execute';
          break;
        case 4:
          this._phase = 'escape';
          break;
      }
    }
  }

  private _queuePlayerAction(kind: 'attack' | 'guard'): void {
    const actors = $game_party.actors;
    const enemies = [...this._troop.enemies];
    if (actors.length === 0 || enemies.length === 0) {
      return;
    }
    const actor = actors[0];
    const target = enemies[0];
    this._pendingActions = [
      {
        battler: actor,
        target,
        action: { kind },
      },
    ];
  }

  private _updateExecute(): void {
    const actors = $game_party.actors;
    const enemies = [...this._troop.enemies];

    if (actors.length === 0 || enemies.length === 0) {
      this._pendingActions = [];
      this._phase = 'turn_end';
      return;
    }

    const enemyActions = enemies.map((enemy) => {
      const choice = selectAction(enemy, actors);
      return {
        battler: enemy,
        target: choice.target,
        action: {
          kind:
            (choice.action === 'attack' ? 'attack' : 'guard') as ActionKind,
        },
      };
    });

    const allActions = [...this._pendingActions, ...enemyActions].sort(
      (a, b) => b.battler.agi - a.battler.agi,
    );

    for (const action of allActions) {
      if (action.battler.hp <= 0) {
        continue;
      }
      executeAction(action.battler, action.target, action.action);
    }

    this._pendingActions = [];
    this._phase = 'turn_end';
  }

  private _updateTurnEnd(): void {
    this._turnCount += 1;

    for (const actor of $game_party.actors) {
      new StateManager(actor).applyPoison();
      new StateManager(actor).applyRegeneration();
      actor.updateStates();
    }
    for (const enemy of this._troop.enemies) {
      new StateManager(enemy).applyPoison();
      new StateManager(enemy).applyRegeneration();
      enemy.updateStates();
    }

    if (this._troop.isDefeated()) {
      this._phase = 'victory';
    } else if ($game_party.actors.every((a) => a.hp === 0)) {
      this._phase = 'defeat';
    } else {
      this._phase = 'input';
    }
  }

  private _startVictory(): void {
    const result = applyResult(this._troop, $game_party, $game_task, $game_temp);
    if (result.wantedReward != null) {
      this._showReward(formatRewardText(result.wantedReward));
      return;
    }
    if (result.tanRewardText != null) {
      this._showReward(result.tanRewardText);
      return;
    }
    this._returnToMap();
  }

  private _showReward(text: string): void {
    this._commandWindow?.dispose();
    this._commandWindow = undefined;
    if (this._statusWindow) {
      this._statusWindow.visible = false;
    }
    this._resultWindow?.set_text(text);
    if (this._resultWindow) {
      this._resultWindow.visible = true;
    }
    this._phase = 'reward';
  }

  private _updateReward(): void {
    if (this._input.trigger('C') || this._input.trigger('B')) {
      this._returnToMap();
    }
  }

  private _returnToMap(): void {
    this._registry.$scene = new Scene_Map(
      this._graphics,
      $game_map.mapId,
      $game_player.x,
      $game_player.y,
      this.scene,
      this._registry,
    );
  }

  private _startDefeat(): void {
    this._registry.$scene = new Scene_Gameover();
  }

  private _startEscape(): void {
    this._returnToMap();
  }
}
