import { describe, expect, it, beforeEach } from 'vitest';
import { Scene_Battle } from '../../../src/scenes/battle/Scene_Battle';
import { Graphics } from '../../../src/rgss/Graphics';
import { Input } from '../../../src/rgss/Input';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { initGlobals, $game_party } from '../../../src/shell/globals';

describe('Scene_Battle', () => {
  beforeEach(() => {
    initGlobals();
    $game_party.addActor(1);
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
});
