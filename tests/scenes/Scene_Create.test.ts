import { describe, it, expect } from 'vitest';
import { Input } from '../../src/rgss/Input';
import { Game_System } from '../../src/data/Game_System';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Actors } from '../../src/data/Game_Actors';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Scene_Create, Window_Create } from '../../src/scenes/Scene_Create';
import actorsJson from '../../public/data/Actors.json';
import { Graphics } from '../../src/rgss/Graphics';

describe('Scene_Create', () => {
  it('creates a Window_Create on start', () => {
    const input = new Input();
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, new SceneRegistry(new Graphics(), input));
    create.start();

    expect(create.createWindow).toBeInstanceOf(Window_Create);
    expect(create.createWindow.index).toBe(0);
  });

  it('adds a named actor to the party when creation is completed', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.name = 'Hero';
    create.createWindow.base_attr = [25, 25, 15, 15];
    create.createWindow.phase = 2;
    create.createWindow.index = 4;

    input.injectKeyDown('Enter');
    registry.tick();
    registry.tick();

    expect(party.actors.length).toBe(1);
    expect(party.actors[0]?.name).toBe('Hero');
  });

  it('does not add actor when attributes do not sum to 80', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.name = 'Hero';
    create.createWindow.base_attr = [20, 20, 20, 21];
    create.createWindow.phase = 2;
    create.createWindow.index = 4;

    input.injectKeyDown('Enter');
    registry.tick();

    expect(party.actors.length).toBe(0);
  });

  it('advances from phase 1 to phase 2 when confirming the next step', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.index = 3;
    input.injectKeyDown('Enter');
    registry.tick();

    expect(create.createWindow.phase).toBe(2);
    expect(create.createWindow.index).toBe(0);
  });
});
