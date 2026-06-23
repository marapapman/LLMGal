import { describe, expect, it, beforeEach } from 'vitest';
import { Scene_Battle } from '../../../src/scenes/battle/Scene_Battle';
import { Graphics } from '../../../src/rgss/Graphics';
import { Input } from '../../../src/rgss/Input';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Map } from '../../../src/scenes/Scene_Map';
import {
  initGlobals,
  $game_party,
  $game_task,
  $game_temp,
  setGameMap,
  setGamePlayer,
  setInput,
} from '../../../src/shell/globals';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Player } from '../../../src/data/map/Game_Player';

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

  it('returns to Scene_Map after victory', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    const scene = new Scene_Battle(graphics, input, registry, 1);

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
  });

  it('uses wanted badman data for battle 198 and clears the wanted event on victory', () => {
    const graphics = new Graphics();
    const input = new Input();
    setInput(input);
    const registry = new SceneRegistry(graphics, input);
    $game_task.setBadman($game_temp);
    const scene = new Scene_Battle(graphics, input, registry, 198);

    registry.$scene = scene;
    registry.tick();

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
    expect($game_party.actors[0].badmanKill).toBe(1);
    expect($game_task.wantedPlace).toBe(0);
    expect($game_temp.badmanPlace).toBe(0);
    expect($game_temp.badMan).toBeNull();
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

    registry.$scene = scene;
    registry.tick();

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
});
