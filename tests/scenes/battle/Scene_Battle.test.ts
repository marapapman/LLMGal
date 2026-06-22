import { describe, expect, it, beforeEach } from 'vitest';
import { Scene_Battle } from '../../../src/scenes/battle/Scene_Battle';
import { Graphics } from '../../../src/rgss/Graphics';
import { Input } from '../../../src/rgss/Input';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Map } from '../../../src/scenes/Scene_Map';
import { initGlobals, $game_party, setGameMap, setGamePlayer, setInput } from '../../../src/shell/globals';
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
});
