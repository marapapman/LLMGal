import { Scene } from '../Scene';
import { Input } from '../../rgss/Input';
import type { Game_Party } from '../../data/Game_Party';
import type { Game_Actors } from '../../data/Game_Actors';
import type { Game_Actor } from '../../data/Game_Actor';
import type { AudioFile } from '../../data/Game_System';
import type { SceneRegistry } from '../scene-registry';
import { Scene_Menu } from './Scene_Menu';
import { Window_Skill } from '../../rgss/window/Window_Skill';
import { WindowHelp } from '../../rgss/window/WindowHelp';
import { WindowCommand } from '../../rgss/window/WindowCommand';
import { $game_system } from '../../shell/globals';
import gmudSystemJson from '../../../public/data/GmudSystem.json';

interface GmudSystemData {
  skill_menu?: unknown;
  buzzer_se?: AudioFile;
  cancel_se?: AudioFile;
  decision_se?: AudioFile;
  equip_se?: AudioFile;
}

const GMUD_SYSTEM = gmudSystemJson as GmudSystemData;

function skillMenuCommands(): string[] {
  const value = GMUD_SYSTEM.skill_menu;
  if (!Array.isArray(value) || value.length === 0) {
    return ['拳脚', '兵刃', '轻功', '内功', '招架', '法术', '知识'];
  }
  return value.map((entry) => String(entry ?? ''));
}

export class Scene_Skill extends Scene {
  static readonly sceneName = 'Scene_Skill';

  private readonly _input: Input;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private _categoryWindow?: WindowCommand;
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

  get categoryWindow(): WindowCommand {
    if (!this._categoryWindow) {
      throw new Error('category window has not been created');
    }
    return this._categoryWindow;
  }

  get helpWindow(): WindowHelp {
    if (!this._helpWindow) {
      throw new Error('help window has not been created');
    }
    return this._helpWindow;
  }

  start(): void {
    const actor = this._party.actors[0] ?? this._defaultActor();
    const commands = skillMenuCommands();
    this._categoryWindow = new WindowCommand(20, 74, 96, commands.length * 32 + 32, commands);
    this._categoryWindow.active = true;
    this._helpWindow = new WindowHelp(116, 396, 504, 64);
    this._helpWindow.visible = false;
    this._skillWindow = new Window_Skill(116, 74, 504, 322, actor, (entry) => {
      if (!entry) {
        this._helpWindow?.set_text('');
        return;
      }
      this._helpWindow?.set_text(`${entry.levelLabel}  ${entry.level}/${entry.points}`);
    });
    this._skillWindow.active = false;
    this._skillWindow.index = -1;
    if (this.phaserScene) {
      this._categoryWindow.bindScene(this.phaserScene);
      this._helpWindow.bindScene(this.phaserScene);
      this._skillWindow.bindScene(this.phaserScene);
    }
  }

  update(): void {
    this._input.update();
    this._helpWindow?.update();
    this._categoryWindow?.update();
    this._skillWindow?.update();

    if (this._categoryWindow?.active) {
      this._updateCategory();
      return;
    }

    this._updateSkillList();
  }

  dispose(): void {
    this._categoryWindow?.dispose();
    this._categoryWindow = undefined;
    this._helpWindow?.dispose();
    this._helpWindow = undefined;
    this._skillWindow?.dispose();
    this._skillWindow = undefined;
  }

  private _updateCategory(): void {
    const category = this._categoryWindow;
    const skillWindow = this._skillWindow;
    if (!category || !skillWindow) {
      return;
    }
    skillWindow.setKungfuType(category.index);
    if (this._input.trigger('B')) {
      this._playSe(GMUD_SYSTEM.cancel_se);
      this._registry.$scene = new Scene_Menu(this._input, this._registry, this._party, this._actors, this.phaserScene);
      return;
    }
    if (this._input.trigger('C') && skillWindow.entries.length === 0) {
      this._playSe(GMUD_SYSTEM.buzzer_se);
      return;
    }
    if (this._input.trigger('C') && skillWindow.entries.length > 0) {
      this._playSe(GMUD_SYSTEM.decision_se);
      category.active = false;
      skillWindow.active = true;
      skillWindow.index = 0;
      if (this._helpWindow) {
        this._helpWindow.visible = true;
      }
      skillWindow.refresh();
    }
  }

  private _updateSkillList(): void {
    const skillWindow = this._skillWindow;
    if (!skillWindow) {
      return;
    }
    if (this._input.trigger('B')) {
      this._playSe(GMUD_SYSTEM.cancel_se);
      this._returnToCategory();
      return;
    }
    if (this._input.trigger('C')) {
      this._toggleSelectedKungfu();
    }
  }

  private _toggleSelectedKungfu(): void {
    const actor = this._party.actors[0] ?? this._defaultActor();
    const skillWindow = this._skillWindow;
    const entry = skillWindow?.selectedSkill;
    if (!skillWindow || !entry) {
      return;
    }
    if (entry.id < 12 || skillWindow.kungfuType === 6) {
      this._playSe(GMUD_SYSTEM.buzzer_se);
      return;
    }
    if (skillWindow.kungfuType === 4) {
      this._playSe(GMUD_SYSTEM.equip_se);
      actor.setParryKungfu(actor.parryKungfuId === entry.id ? 0 : entry.id);
      this._returnToCategory();
      return;
    }
    const nextEquipped = !entry.equipped;
    if (nextEquipped) {
      for (const item of skillWindow.entries) {
        actor.setKungfuEquipped(item.id, false);
      }
    }
    this._playSe(GMUD_SYSTEM.equip_se);
    actor.setKungfuEquipped(entry.id, nextEquipped);
    this._returnToCategory();
  }

  private _returnToCategory(): void {
    this._skillWindow?.refresh();
    if (this._skillWindow) {
      this._skillWindow.active = false;
      this._skillWindow.index = -1;
    }
    if (this._categoryWindow) {
      this._categoryWindow.active = true;
    }
    if (this._helpWindow) {
      this._helpWindow.visible = false;
    }
  }

  private _defaultActor(): Game_Actor {
    const actor = this._actors.get(1);
    if (!actor) {
      throw new Error('no default actor available');
    }
    return actor;
  }

  private _playSe(se: AudioFile | undefined): void {
    if (se != null) {
      $game_system.sePlay(se);
    }
  }
}
