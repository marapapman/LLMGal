import { Scene } from '../Scene';
import { Graphics } from '../../rgss/Graphics';
import type { Input } from '../../rgss/Input';
import { SceneRegistry } from '../scene-registry';
import { Game_Enemy } from '../../data/battle/Game_Enemy';
import { Game_Troop } from '../../data/battle/Game_Troop';
import type { Game_Battler } from '../../data/battle/Game_Battler';
import {
  availableSpecialSkillIds,
  executeAction,
  type Action,
  type ActionKind,
} from '../../systems/battle/actions';
import { selectAction } from '../../systems/battle/ai';
import { StateManager } from '../../systems/battle/states';
import { WindowHelp } from '../../rgss/window/WindowHelp';
import { Window_BattleCommand } from './Window_BattleCommand';
import { Window_BattleStatus } from './Window_BattleStatus';
import { Spriteset_Battle } from './Spriteset_Battle';

import { Scene_Gameover } from './Scene_Gameover';
import { Scene_Map } from '../Scene_Map';
import { Scene_Scroll } from '../Scene_Scroll';
import { splitHelpText } from '../help-text';
import type { EquipItem } from '../../data/Game_Actor';
import type { AudioFile } from '../../data/Game_System';
import { weaponEquipData } from '@data/weapon-data';
import { RPG_Skill } from '../../data/rpg/RPG_Skill';
import { $game_map, $game_party, $game_player, $game_system, $game_task, $game_temp } from '../../shell/globals';
import { RPG_Enemy } from '../../data/rpg/RPG_Enemy';
import { applyResult } from '../../systems/battle/result';
import { formatRewardText } from '../reward-text';
import troopsJson from '../../../public/data/Troops.json';
import enemiesJson from '../../../public/data/Enemies.json';
import gmudSkillJson from '../../../public/data/GmudSkill.json';
import gmudTaskJson from '../../../public/data/GmudTask.json';
import gmudTextJson from '../../../public/data/GmudText.json';

type BattlePhase =
  | 'start'
  | 'input'
  | 'execute'
  | 'turn_end'
  | 'victory'
  | 'reward'
  | 'sword_message'
  | 'defeat'
  | 'escape';

type SwordMessageMode = 'start' | 'next' | 'pass' | 'fail';

interface SwordTextData {
  sword_battle?: unknown;
  sword_pass?: string;
  sword_fail?: string;
  sword_win?: string;
  sword_no_match?: unknown;
  win_shan_king?: string;
}

interface SwordWeaponData {
  sword_weapon?: unknown;
}

const GMUD_TEXT = gmudTextJson as SwordTextData;

function parseSwordWeapons(data: SwordWeaponData): number[] {
  const value = data.sword_weapon;
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry: unknown) => Number(entry))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
    .map((entry) => Math.floor(entry));
}

const SWORD_WEAPONS = parseSwordWeapons(gmudTaskJson as SwordWeaponData);

export class Scene_Battle extends Scene {
  static readonly sceneName = 'Scene_Battle';

  private readonly _graphics: Graphics;
  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private readonly _troopId: number;
  private readonly _battleType: number;
  private readonly _enemyTemplates: (RPG_Enemy | null)[];
  private readonly _skillTemplates: (RPG_Skill | null)[];
  private _troop = new Game_Troop();
  private _phase: BattlePhase = 'start';
  private _commandWindow?: Window_BattleCommand;
  private _statusWindow?: Window_BattleStatus;
  private _resultWindow?: WindowHelp;
  private _spriteset?: Spriteset_Battle;
  private _turnCount = 0;
  private _swordStep = 0;
  private _swordMessageMode: SwordMessageMode = 'start';
  private _pendingActions: Array<{
    battler: Game_Battler;
    target: Game_Battler;
    action: Action;
  }> = [];

  constructor(
    graphics: Graphics,
    input: Input,
    registry: SceneRegistry,
    troopId: number,
    phaserScene?: unknown,
    battleType = 0,
  ) {
    super(phaserScene);
    this._graphics = graphics;
    this._input = input;
    this._registry = registry;
    this._troopId = troopId;
    this._battleType = battleType;
    this._enemyTemplates = enemiesJson.map((e) =>
      e ? new RPG_Enemy(e as Record<string, unknown>) : null,
    );
    this._skillTemplates = gmudSkillJson.map((skill) =>
      skill ? new RPG_Skill(skill as Record<string, unknown>) : null,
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
    $game_temp.inBattle = true;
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
    if (this._battleType === 1) {
      this._showSwordBattlePrompt();
    } else {
      this._phase = 'input';
    }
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
      case 'sword_message':
        this._updateSwordMessage();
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
        case 2:
          if (this._queuePlayerSkill()) {
            this._phase = 'execute';
          }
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

  private _queuePlayerSkill(): boolean {
    const actors = $game_party.actors;
    const enemies = [...this._troop.enemies];
    if (actors.length === 0 || enemies.length === 0) {
      return false;
    }
    const actor = actors[0];
    const skill = this._firstBattleSkill(actor);
    if (skill == null) {
      this._showInputMessage('没有可用技能。');
      return false;
    }
    this._pendingActions = [
      {
        battler: actor,
        target: skill.target === 0 ? actor : enemies[0],
        action: { kind: 'skill', skill },
      },
    ];
    return true;
  }

  private _firstBattleSkill(actor: Game_Battler): RPG_Skill | null {
    for (const skillId of availableSpecialSkillIds(actor)) {
      const skill = this._skillTemplates[skillId];
      if (skill != null && skill.target !== 0) {
        return skill;
      }
    }
    return null;
  }

  private _showInputMessage(text: string): void {
    const [line1, line2] = splitHelpText(text);
    this._resultWindow?.set_text(line1, line2);
    if (this._resultWindow) {
      this._resultWindow.visible = true;
    }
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
    if ($game_temp.bossBattle) {
      this._startBossEnding();
      return;
    }
    if (this._battleType === 1) {
      this._handleSwordVictory();
      return;
    }
    const result = applyResult(this._troop, $game_party, $game_task, $game_temp);
    if (result.wantedReward != null) {
      this._showReward(formatRewardText(result.wantedReward));
      return;
    }
    if (result.tanRewardText != null) {
      this._showReward(result.tanRewardText);
      return;
    }
    if (result.newHomeWon) {
      this._showReward(this._swordText(
        'win_shan_king',
        '山大王跪地求饶，愿意让出山谷作为你的住所，并为你当管家。',
      ));
      return;
    }
    this._returnToMap();
  }

  private _startBossEnding(): void {
    const enemyId = this._troop.enemies[0]?.id ?? this._troopId;
    $game_temp.gameover = false;
    $game_temp.toEnd = enemyId - 193;
    this._registry.$scene = new Scene_Scroll($game_temp.toEnd, this.phaserScene);
  }

  private _showReward(text: string): void {
    this._commandWindow?.dispose();
    this._commandWindow = undefined;
    if (this._statusWindow) {
      this._statusWindow.visible = false;
    }
    const [line1, line2] = splitHelpText(text);
    this._resultWindow?.set_text(line1, line2);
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
    this._finishBattle();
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
    if (this._battleType === 1) {
      this._showSwordFailure(this._swordText('sword_fail', '墨邪对干匠说，老公，他也不过如此嘛，不能让他进咱们的铸剑谷。'));
      return;
    }
    this._finishBattle();
    this._registry.$scene = new Scene_Gameover();
  }

  private _startEscape(): void {
    this._returnToMap();
  }

  private _showSwordBattlePrompt(): void {
    const weaponId = this._swordWeaponId();
    if (weaponId > 0) {
      $game_party.gainWeapon(weaponId, 1);
      const weapon = this._weaponEquipData(weaponId);
      if (weapon != null) {
        $game_party.actors[0]?.equipByType('weapon', weapon);
      }
    }
    this._showSwordMessage(
      this._swordTextEntry('sword_battle', this._swordStep, '干匠递给你一把兵器，说道：先让我的夫人墨邪试试你吧。'),
      'start',
    );
  }

  private _updateSwordMessage(): void {
    if (!this._input.trigger('C') && !this._input.trigger('B')) {
      return;
    }
    switch (this._swordMessageMode) {
      case 'start':
        this._resultWindow?.clear();
        if (this._resultWindow) {
          this._resultWindow.visible = false;
        }
        if (this._statusWindow) {
          this._statusWindow.visible = true;
        }
        if (this._commandWindow) {
          this._commandWindow.visible = true;
        }
        for (const enemy of this._troop.enemies) {
          enemy.hp = enemy.maxhp;
        }
        this._phase = 'input';
        break;
      case 'next':
        if (this._swordStep < SWORD_WEAPONS.length) {
          this._showSwordBattlePrompt();
        } else {
          const actor = $game_party.actors[0];
          if (actor) {
            actor.swordBattle = true;
          }
          this._showSwordMessage(
            this._swordText('sword_pass', '干匠冲你一躬身，施主武艺果然了得，好吧，去我的铸剑谷自己去打造趁手的武器吧。'),
            'pass',
          );
        }
        break;
      case 'pass':
        this._finishBattle();
        this._registry.$scene = new Scene_Map(
          this._graphics,
          67,
          9,
          11,
          this.scene,
          this._registry,
        );
        break;
      case 'fail':
        this._returnToMap();
        break;
    }
  }

  private _handleSwordVictory(): void {
    const actor = $game_party.actors[0];
    const requiredWeaponId = this._swordWeaponId();
    if (actor?.equips[0]?.id !== requiredWeaponId) {
      this._removeSwordWeapon(requiredWeaponId);
      this._showSwordFailure(
        this._swordTextEntry('sword_no_match', this._swordStep, '墨邪哼了一声：你这算什么？'),
      );
      return;
    }
    this._removeSwordWeapon(requiredWeaponId);
    this._swordStep += 1;
    this._showSwordMessage(
      this._swordText('sword_win', '你看了看干匠，还考什么？'),
      'next',
    );
  }

  private _showSwordFailure(text: string): void {
    this._showSwordMessage(text, 'fail');
  }

  private _finishBattle(): void {
    $game_system.bgmPlay(this._mapBgm());
    $game_temp.inBattle = false;
  }

  private _mapBgm(): AudioFile | null {
    const value = $game_temp.mapBgm;
    if (typeof value !== 'object' || value == null) {
      return null;
    }
    const record = value as { name?: unknown; volume?: unknown; pitch?: unknown };
    const name = String(record.name ?? '');
    if (name.length === 0) {
      return null;
    }
    const volume = Number(record.volume ?? 100);
    const pitch = Number(record.pitch ?? 100);
    return {
      name,
      volume: Number.isFinite(volume) ? volume : 100,
      pitch: Number.isFinite(pitch) ? pitch : 100,
    };
  }

  private _showSwordMessage(text: string, mode: SwordMessageMode): void {
    this._commandWindow?.dispose();
    this._commandWindow = new Window_BattleCommand(
      ['攻击', '防御', '技能', '物品', '逃跑'],
      0,
      320,
      160,
      160,
    );
    this._commandWindow.visible = false;
    if (this.phaserScene) {
      this._commandWindow.bindScene(this.phaserScene);
    }
    if (this._statusWindow) {
      this._statusWindow.visible = false;
    }
    const [line1, line2] = splitHelpText(text);
    this._resultWindow?.set_text(line1, line2);
    if (this._resultWindow) {
      this._resultWindow.visible = true;
    }
    this._swordMessageMode = mode;
    this._phase = 'sword_message';
  }

  private _removeSwordWeapon(weaponId: number): void {
    if (weaponId <= 0) {
      return;
    }
    $game_party.loseWeapon(weaponId, 1);
    const actor = $game_party.actors[0];
    if (actor?.equips[0]?.id === weaponId) {
      actor.unequip(0);
    }
  }

  private _swordWeaponId(): number {
    return SWORD_WEAPONS[this._swordStep] ?? 0;
  }

  private _weaponEquipData(weaponId: number): EquipItem | null {
    return weaponEquipData(weaponId);
  }

  private _swordText(key: keyof SwordTextData, fallback: string): string {
    const value = GMUD_TEXT[key];
    return typeof value === 'string' ? value : fallback;
  }

  private _swordTextEntry(
    key: keyof SwordTextData,
    index: number,
    fallback: string,
  ): string {
    const value = GMUD_TEXT[key];
    if (Array.isArray(value)) {
      return String(value[index] ?? fallback);
    }
    return fallback;
  }
}
