import { describe, it, expect, beforeEach } from 'vitest';
import { Input } from '../../../src/rgss/Input';
import { Graphics } from '../../../src/rgss/Graphics';
import { Game_System } from '../../../src/data/Game_System';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { Game_Switches } from '../../../src/data/Game_Switches';
import { Game_Variables } from '../../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../../src/data/Game_SelfSwitches';
import { Game_Screen } from '../../../src/data/Game_Screen';
import { Game_Actors } from '../../../src/data/Game_Actors';
import type { ActorData } from '../../../src/data/Game_Actor';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Player } from '../../../src/data/map/Game_Player';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Skill } from '../../../src/scenes/menu/Scene_Skill';
import gmudSystemJson from '../../../public/data/GmudSystem.json';
import {
  $game_actors,
  $game_party,
  $game_system,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameSystem,
  setGameTemp,
  setGameScreen,
  setGameActors,
  setGameParty,
  setGameMap,
  setGamePlayer,
  setInput,
} from '../../../src/shell/globals';

const exportedGmudSystem = gmudSystemJson as {
  buzzer_se: { name: string };
  cancel_se: { name: string };
  decision_se: { name: string };
  equip_se: { name: string };
};

function tap(scene: Scene_Skill, input: Input, code = 'Enter'): void {
  input.injectKeyDown(code);
  scene.update();
  input.injectKeyUp(code);
  scene.update();
}

function resetGlobals(customActors?: ActorData[]): void {
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  setGameScreen(new Game_Screen());
  setInput(new Input());
  const actors = new Game_Actors(customActors ?? []);
  setGameActors(actors);
  setGameParty(new Game_Party(actors));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
}

describe('Scene_Skill', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('displays kungfu categories and equips a selected kungfu', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        final_level: 99,
        exp_basis: 30,
        exp_inflation: 30,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 500, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    $game_party.addActor(1);
    actor.learnKungfu(12, 3, 4);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();

    expect(scene.categoryWindow.active).toBe(true);
    expect(scene.categoryWindow.get_command_name(0)).toBe('拳脚');
    expect(scene.skillWindow.entries[0]?.id).toBe(12);

    tap(scene, input);
    expect(scene.categoryWindow.active).toBe(false);
    expect(scene.skillWindow.active).toBe(true);
    expect(scene.helpWindow.visible).toBe(true);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.decision_se.name);

    tap(scene, input);
    expect(actor.kungfuList.find((entry) => entry.id === 12)?.equipped).toBe(true);
    expect(scene.categoryWindow.active).toBe(true);
    expect(scene.skillWindow.active).toBe(false);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.equip_se.name);
  });

  it('returns to Scene_Menu when B is pressed', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();

    input.injectKeyDown('Escape');
    scene.update();
    registry.tick();

    expect(registry.$scene?.sceneName).toBe('Scene_Menu');
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.cancel_se.name);
  });

  it('returns from the kungfu list to the category window with B', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    $game_party.addActor(1);
    actor.learnKungfu(12, 3, 4);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();

    tap(scene, input);
    expect(scene.skillWindow.active).toBe(true);

    tap(scene, input, 'Escape');

    expect(scene.categoryWindow.active).toBe(true);
    expect(scene.skillWindow.active).toBe(false);
    expect(scene.helpWindow.visible).toBe(false);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.cancel_se.name);
  });

  it('equips parry kungfu in a separate slot from the attack kungfu flag', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    $game_party.addActor(1);
    actor.learnKungfu(10, 10, 0);
    actor.learnKungfu(12, 3, 4);
    actor.setKungfuEquipped(12, true);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();
    scene.categoryWindow.index = 4;
    scene.update();

    expect(scene.skillWindow.entries.map((entry) => entry.id)).toEqual([10, 12]);

    tap(scene, input);
    tap(scene, input);

    expect(actor.parryKungfuId).toBe(0);
    expect(scene.skillWindow.active).toBe(true);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
    expect(actor.kungfuList.find((entry) => entry.id === 10)?.equipped).toBe(false);
    expect(actor.kungfuList.find((entry) => entry.id === 12)?.equipped).toBe(true);

    scene.skillWindow.index = 1;
    tap(scene, input);

    expect(actor.parryKungfuId).toBe(12);
    expect(actor.kungfuList.find((entry) => entry.id === 12)?.equipped).toBe(true);
    expect(scene.categoryWindow.active).toBe(true);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.equip_se.name);
  });

  it('keeps the category window active when the selected category has no entries', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);
    $game_party.addActor(1);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();
    scene.categoryWindow.index = 5;
    scene.update();

    expect(scene.skillWindow.entries.length).toBe(0);

    tap(scene, input);

    expect(scene.categoryWindow.active).toBe(true);
    expect(scene.skillWindow.active).toBe(false);
    expect(scene.helpWindow.visible).toBe(false);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
  });

  it('does not equip knowledge kungfu from the skill list', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    $game_party.addActor(1);
    actor.learnKungfu(11, 3, 4);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();
    scene.categoryWindow.index = 6;
    scene.update();

    tap(scene, input);
    tap(scene, input);

    expect(actor.kungfuList.find((entry) => entry.id === 11)?.equipped).toBe(false);
    expect(scene.skillWindow.active).toBe(true);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
  });

  it('does not equip basic attack kungfu outside the parry category', () => {
    resetGlobals([
      null as unknown as ActorData,
      {
        id: 1,
        name: 'Hero',
        character_name: 'MainChar_Boy',
        class_id: 1,
        initial_level: 1,
        parameters: [
          [0, 0, 0, 0, 0, 0],
          [100, 100, 10, 5, 5, 5],
        ],
      } as ActorData,
    ]);

    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    $game_party.addActor(1);
    actor.learnKungfu(2, 10, 0);

    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Skill(input, registry, $game_party, $game_actors);
    scene.start();

    tap(scene, input);
    tap(scene, input);

    expect(actor.kungfuList.find((entry) => entry.id === 2)?.equipped).toBe(false);
    expect(scene.skillWindow.active).toBe(true);
    expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
  });
});
