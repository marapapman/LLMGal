import { describe, expect, it, beforeEach } from 'vitest';
import { Scene_Battle } from '../../../src/scenes/battle/Scene_Battle';
import { Graphics } from '../../../src/rgss/Graphics';
import { Input } from '../../../src/rgss/Input';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Map } from '../../../src/scenes/Scene_Map';
import { Scene_Scroll } from '../../../src/scenes/Scene_Scroll';
import {
  initGlobals,
  $game_party,
  $game_system,
  $game_task,
  $game_temp,
  setGameMap,
  setGamePlayer,
  setInput,
} from '../../../src/shell/globals';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Player } from '../../../src/data/map/Game_Player';

function helpText(scene: Scene_Battle): string {
  const helpWindow = scene.helpWindow;
  return [helpWindow?.text ?? '', helpWindow?.text2 ?? ''].join('');
}

function press(scene: Scene_Battle, input: Input, code: string): void {
  input.injectKeyDown(code);
  input.update();
  scene.update();
  input.injectKeyUp(code);
  input.update();
  scene.update();
}

describe('Scene_Battle', () => {
  beforeEach(() => {
    initGlobals();
    $game_party.addActor(1);
    const map = new Game_Map();
    map.setup(1);
    setGameMap(map);
    const player = new Game_Player();
    player.moveto(0, 0);
    setGamePlayer(player);
  });

  it('starts and sets up the troop', () => {
    const graphics = new Graphics();
    const input = new Input();
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);

    scene.start();

    expect(scene.phase).toBe('input');
    expect($game_temp.inBattle).toBe(true);
    expect(scene.troop.enemies.length).toBeGreaterThan(0);
  });

  it('transitions to execute after confirming attack', () => {
    const graphics = new Graphics();
    const input = new Input();
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);

    scene.start();
    input.injectKeyDown('Enter');
    input.update();
    scene.update();

    expect(scene.phase).toBe('execute');
  });

  it('uses the first equipped attack special from the skill command', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const actor = $game_party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    actor.restore({ maxmp: 200, mp: 200 });
    actor.learnKungfu(8, 80);
    actor.learnKungfu(52, 30);
    actor.setKungfuEquipped(52, true);
    const scene = new Scene_Battle(graphics, input, registry, 1);

    registry.$scene = scene;
    scene.start();
    const mpBefore = actor.mp;

    press(scene, input, 'ArrowDown');
    press(scene, input, 'ArrowDown');
    press(scene, input, 'Enter');

    expect(actor.mp).toBe(mpBefore - 30);
  });

  it('keeps input open when the actor has no attack special skill', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);

    registry.$scene = scene;
    scene.start();

    press(scene, input, 'ArrowDown');
    press(scene, input, 'ArrowDown');
    press(scene, input, 'Enter');

    expect(scene.phase).toBe('input');
    expect(helpText(scene)).toContain('没有可用技能');
  });

  it('returns to Scene_Map after victory', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);
    const mapBgm = { name: 'MapTheme', volume: 90, pitch: 100 };
    $game_temp.mapBgm = mapBgm;
    $game_system.bgmPlay({ name: 'BattleTheme', volume: 100, pitch: 100 });

    registry.$scene = scene;
    scene.start();

    // Ensure all enemies are already dead so victory is triggered.
    for (const enemy of scene.troop.enemies) {
      enemy.hp = 0;
    }

    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect($game_temp.inBattle).toBe(false);
    expect($game_system.playingBgm?.name).toBe(mapBgm.name);
  });

  it('uses wanted badman data for battle 198 and clears the wanted event on victory', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    $game_task.setBadman($game_temp);
    const scene = new Scene_Battle(graphics, input, registry, 198);
    const mapBgm = { name: 'MapTheme', volume: 90, pitch: 100 };
    $game_temp.mapBgm = mapBgm;
    $game_system.bgmPlay({ name: 'BattleTheme', volume: 100, pitch: 100 });

    registry.$scene = scene;
    registry.tick();

    expect($game_temp.inBattle).toBe(true);
    expect(scene.troop.enemies).toHaveLength(1);
    expect(scene.troop.enemies[0].id).toBe(198);
    expect(scene.troop.enemies[0].name).toBe($game_task.wantedName);

    scene.troop.enemies[0].hp = 0;
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect(registry.$scene).toBe(scene);
    expect(scene.phase).toBe('reward');
    expect(scene.helpWindow?.text).toContain('你被奖励了');

    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect($game_temp.inBattle).toBe(false);
    expect($game_system.playingBgm?.name).toBe(mapBgm.name);
    expect($game_party.actors[0].badmanKill).toBe(1);
    expect($game_task.wantedPlace).toBe(0);
    expect($game_temp.badmanPlace).toBe(0);
    expect($game_temp.badMan).toBeNull();
  });

  it('switches to the ending scroll after boss victory', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 196);
    $game_temp.bossBattle = true;
    $game_temp.gameover = true;

    registry.$scene = scene;
    scene.start();

    expect(scene.troop.enemies[0]?.id).toBe(196);

    scene.troop.enemies[0].hp = 0;
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect($game_temp.gameover).toBe(false);
    expect($game_temp.toEnd).toBe(3);
    expect(registry.$scene).toBeInstanceOf(Scene_Scroll);
    expect((registry.$scene as Scene_Scroll).endingId).toBe(3);
  });

  it('falls back to a single NPC enemy and shows tan reward text', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const actor = $game_party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    actor.tanId = 1;
    $game_party.gainItem(21, 1);
    const scene = new Scene_Battle(graphics, input, registry, 163);

    scene.start();

    expect(scene.troop.enemies).toHaveLength(1);
    expect(scene.troop.enemies[0].id).toBe(163);

    scene.troop.enemies[0].hp = 0;
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();

    expect(scene.phase).toBe('reward');
    expect(scene.helpWindow?.text).toBe('你得到了50000经验值。');
    expect(actor.tanId).toBe(2);
    expect(actor.exp).toBeGreaterThan(50000);
  });

  it('marks Peach Blossom Valley as owned after defeating the mountain king', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const actor = $game_party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const scene = new Scene_Battle(graphics, input, registry, 162);

    registry.$scene = scene;
    registry.tick();

    expect(scene.troop.enemies).toHaveLength(1);
    expect(scene.troop.enemies[0].id).toBe(162);

    scene.troop.enemies[0].hp = 0;
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();

    expect(scene.phase).toBe('reward');
    expect(helpText(scene)).toContain('山大王跪地求饶');
    expect(actor.haveNewHome).toBe(true);
    expect(actor.roomLevel).toBe(1);

    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
  });

  it('restores the map BGM after escaping', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);
    const mapBgm = { name: 'MapTheme', volume: 90, pitch: 100 };
    $game_temp.mapBgm = mapBgm;
    $game_system.bgmPlay({ name: 'BattleTheme', volume: 100, pitch: 100 });

    registry.$scene = scene;
    scene.start();

    for (let i = 0; i < 4; i += 1) {
      input.injectKeyDown('ArrowDown');
      input.update();
      scene.update();
      input.injectKeyUp('ArrowDown');
      input.update();
      scene.update();
    }
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect($game_temp.inBattle).toBe(false);
    expect($game_system.playingBgm?.name).toBe(mapBgm.name);
  });

  it('runs the sword challenge stages and transfers to Sword Valley after passing', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const actor = $game_party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const scene = new Scene_Battle(graphics, input, registry, 149, undefined, 1);

    registry.$scene = scene;
    registry.tick();

    expect(scene.phase).toBe('sword_message');
    expect(helpText(scene)).toContain('大砍刀');
    expect(actor.equips[0]?.id).toBe(8);

    for (const expectedWeaponId of [8, 15, 25, 21]) {
      expect(actor.equips[0]?.id).toBe(expectedWeaponId);
      input.injectKeyDown('Enter');
      input.update();
      scene.update();
      input.injectKeyUp('Enter');
      input.update();
      expect(scene.phase).toBe('input');

      scene.troop.enemies[0].hp = 0;
      input.injectKeyDown('Enter');
      input.update();
      scene.update();
      scene.update();
      scene.update();
      scene.update();
      input.injectKeyUp('Enter');
      input.update();

      expect(scene.phase).toBe('sword_message');
      expect(helpText(scene)).toContain('还考什么');
      expect(actor.equips[0]).toBeNull();

      input.injectKeyDown('Enter');
      input.update();
      scene.update();
      input.injectKeyUp('Enter');
      input.update();
    }

    expect(scene.phase).toBe('sword_message');
    expect(helpText(scene)).toContain('铸剑谷');
    expect(actor.swordBattle).toBe(true);

    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
  });

  it('fails the sword challenge when the required weapon is not equipped', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const actor = $game_party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const scene = new Scene_Battle(graphics, input, registry, 149, undefined, 1);

    registry.$scene = scene;
    registry.tick();
    actor.unequip(0);
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();

    scene.troop.enemies[0].hp = 0;
    input.injectKeyDown('Enter');
    input.update();
    scene.update();
    scene.update();
    scene.update();
    scene.update();
    input.injectKeyUp('Enter');
    input.update();

    expect(scene.phase).toBe('sword_message');
    expect(helpText(scene)).toContain('我们考的是刀');
    expect(actor.swordBattle).toBe(false);
    expect($game_party.weaponNumber(8)).toBe(0);
  });
});
