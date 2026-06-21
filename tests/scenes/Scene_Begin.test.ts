import { describe, it, expect } from 'vitest';
import { Input } from '../../src/rgss/Input';
import { Game_System } from '../../src/data/Game_System';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Actors } from '../../src/data/Game_Actors';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Scene_Begin } from '../../src/scenes/Scene_Begin';
import { Scene_Create } from '../../src/scenes/Scene_Create';
import actorsJson from '../../public/data/Actors.json';
import { Graphics } from '../../src/rgss/Graphics';

describe('Scene_Begin', () => {
  it('starts with background and story text visible', () => {
    const input = new Input();
    const system = new Game_System();
    const registry = new SceneRegistry(new Graphics(), input);
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const begin = new Scene_Begin(input, system, registry, party, actors);
    begin.start();

    expect(begin.backgroundVisible).toBe(true);
    expect(begin.storyText.length).toBeGreaterThan(0);
  });

  it('switches to Scene_Create when pressing C', () => {
    const input = new Input();
    const system = new Game_System();
    const registry = new SceneRegistry(new Graphics(), input);
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const begin = new Scene_Begin(input, system, registry, party, actors);

    registry.$scene = begin;
    registry.tick();

    input.injectKeyDown('Enter');
    registry.tick();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Create);
  });

  it('dispose cleans up without error', () => {
    const input = new Input();
    const system = new Game_System();
    const registry = new SceneRegistry(new Graphics(), input);
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const begin = new Scene_Begin(input, system, registry, party, actors);

    begin.start();
    expect(() => begin.dispose()).not.toThrow();
    expect(begin.backgroundVisible).toBe(false);
    expect(begin.storyText).toBe('');
  });

  it('works without phaserScene (no rendering, pure logic)', () => {
    const input = new Input();
    const system = new Game_System();
    const registry = new SceneRegistry(new Graphics(), input);
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const begin = new Scene_Begin(input, system, registry, party, actors);

    begin.start();
    expect(begin.backgroundVisible).toBe(true);
    expect(begin.storyText).toBe('很久很久以前……');
    begin.dispose();
    expect(begin.backgroundVisible).toBe(false);
  });
});
