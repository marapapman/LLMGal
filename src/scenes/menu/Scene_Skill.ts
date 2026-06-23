import { Scene } from '../Scene';
import { Input } from '../../rgss/Input';
import type { Game_Party } from '../../data/Game_Party';
import type { Game_Actors } from '../../data/Game_Actors';
import type { SceneRegistry } from '../scene-registry';
import { Scene_Menu } from './Scene_Menu';
import { Window_Skill } from '../../rgss/window/Window_Skill';
import { WindowHelp } from '../../rgss/window/WindowHelp';
import skillsJson from '../../../public/data/Skills.json';

interface SkillData {
  id: number;
  name: string;
  description: string;
  sp_cost: number;
  power: number;
}

export class Scene_Skill extends Scene {
  static readonly sceneName = 'Scene_Skill';

  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private _skillWindow?: Window_Skill;
  private _helpWindow?: WindowHelp;

  constructor(input: Input, registry: SceneRegistry, party: Game_Party, actors: Game_Actors, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._registry = registry;
    this._party = party;
    this._actors = actors;
  }

  get skillWindow(): Window_Skill {
    if (!this._skillWindow) {
      throw new Error('skill window has not been created');
    }
    return this._skillWindow;
  }

  get helpWindow(): WindowHelp {
    if (!this._helpWindow) {
      throw new Error('help window has not been created');
    }
    return this._helpWindow;
  }

  start(): void {
    this._helpWindow = new WindowHelp(0, 0, 640, 64);
    const actor = this._party.actors[0] ?? this._defaultActor();
    this._skillWindow = new Window_Skill(0, 64, 640, 416, actor, (entry) => {
      this._helpWindow?.set_text(entry?.name ?? '', entry?.description ?? '');
    });
    if (this.phaserScene) {
      this._helpWindow.bindScene(this.phaserScene);
      this._skillWindow.bindScene(this.phaserScene);
    }
  }

  update(): void {
    this._input.update();
    this._helpWindow?.update();
    this._skillWindow?.update();

    if (this._input.trigger('B')) {
      this._registry.$scene = new Scene_Menu(this._input, this._registry, this._party, this._actors, this.phaserScene);
      return;
    }

    if (this._input.trigger('C')) {
      this._useSkill();
    }
  }

  dispose(): void {
    this._helpWindow?.dispose();
    this._helpWindow = undefined;
    this._skillWindow?.dispose();
    this._skillWindow = undefined;
  }

  private _useSkill(): void {
    const entry = this._skillWindow?.selectedSkill;
    const actor = this._party.actors[0];
    if (!entry || !actor || actor.sp < entry.spCost) {
      return;
    }
    const data = skillsJson[entry.id] as SkillData | undefined;
    if (!data) {
      return;
    }
    actor.sp -= entry.spCost;
    if (data.power > 0) {
      actor.gainHp(data.power);
    }
  }

  private _defaultActor(): import('../../data/Game_Actor').Game_Actor {
    const actor = this._actors.get(1);
    if (!actor) {
      throw new Error('no default actor available');
    }
    return actor;
  }
}
