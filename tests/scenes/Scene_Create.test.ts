import { describe, it, expect, beforeEach } from 'vitest';
import { Input } from '../../src/rgss/Input';
import { Game_System } from '../../src/data/Game_System';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Map } from '../../src/data/map/Game_Map';
import { Game_Player } from '../../src/data/map/Game_Player';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Switches } from '../../src/data/Game_Switches';
import { Game_Variables } from '../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../src/data/Game_SelfSwitches';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Scene_Create, Window_Create } from '../../src/scenes/Scene_Create';
import { Scene_Map } from '../../src/scenes/Scene_Map';
import actorsJson from '../../public/data/Actors.json';
import { Graphics } from '../../src/rgss/Graphics';
import {
  setGameMap,
  setGamePlayer,
  setGameSystem,
  setGameTemp,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameParty,
  setGameActor,
  setInput,
} from '../../src/shell/globals';

function resetGlobals(): void {
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  setInput(new Input());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameParty(new Game_Party(actors));
  setGameActor(actors.get(1)!);
  setGamePlayer(new Game_Player());
  setGameMap(new Game_Map());
}

describe('Scene_Create', () => {
  beforeEach(() => {
    resetGlobals();
  });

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

  it('starts with four equal base attributes that sum to 80', () => {
    const input = new Input();
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, new SceneRegistry(new Graphics(), input));
    create.start();

    expect(create.createWindow.base_attr).toEqual([20, 20, 20, 20]);
    expect(create.createWindow.attr_sum).toBe(80);
  });

  it('moves index down with DOWN key and wraps from last to first', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    expect(create.createWindow.index).toBe(0);

    input.injectKeyDown('ArrowDown');
    registry.tick();
    input.injectKeyUp('ArrowDown');
    registry.tick();
    expect(create.createWindow.index).toBe(1);

    create.createWindow.index = 5;
    input.injectKeyDown('ArrowDown');
    registry.tick();
    expect(create.createWindow.index).toBe(0);
  });

  it('moves index up with UP key and wraps from first to last', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    input.injectKeyDown('ArrowUp');
    registry.tick();
    input.injectKeyUp('ArrowUp');
    registry.tick();
    expect(create.createWindow.index).toBe(5);

    create.createWindow.index = 2;
    input.injectKeyDown('ArrowUp');
    registry.tick();
    input.injectKeyUp('ArrowUp');
    registry.tick();
    expect(create.createWindow.index).toBe(1);
  });

  it('appends letters to the name when the name item is selected', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    expect(create.createWindow.index).toBe(0);

    input.injectKeyDown('KeyH');
    registry.tick();
    input.injectKeyUp('KeyH');
    registry.tick();
    expect(create.createWindow.name).toBe('H');

    input.injectKeyDown('KeyI');
    registry.tick();
    input.injectKeyUp('KeyI');
    registry.tick();
    expect(create.createWindow.name).toBe('HI');
  });

  it('limits the name length to 8 characters', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    create.createWindow.name = 'ABCDEFGH';

    input.injectKeyDown('KeyI');
    registry.tick();
    expect(create.createWindow.name).toBe('ABCDEFGH');
  });

  it('removes the last character with Backspace when the name item is selected', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    create.createWindow.name = 'Hero';

    input.injectKeyDown('Backspace');
    registry.tick();
    input.injectKeyUp('Backspace');
    registry.tick();
    expect(create.createWindow.name).toBe('Her');

    create.createWindow.name = '';
    input.injectKeyDown('Backspace');
    registry.tick();
    expect(create.createWindow.name).toBe('');
  });

  it('does not input letters when an attribute item is selected', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    create.createWindow.index = 1;

    input.injectKeyDown('KeyH');
    registry.tick();
    expect(create.createWindow.name).toBe('');
  });

  it('increases the selected attribute with RIGHT and decreases with LEFT', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    create.createWindow.index = 1;

    input.injectKeyDown('ArrowRight');
    registry.tick();
    input.injectKeyUp('ArrowRight');
    registry.tick();
    expect(create.createWindow.base_attr[0]).toBe(21);

    input.injectKeyDown('ArrowLeft');
    registry.tick();
    input.injectKeyUp('ArrowLeft');
    registry.tick();
    expect(create.createWindow.base_attr[0]).toBe(20);
  });

  it('adjusts each of the four attributes independently', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    for (let i = 0; i < 4; i++) {
      create.createWindow.index = i + 1;
      input.injectKeyDown('ArrowRight');
      registry.tick();
      input.injectKeyUp('ArrowRight');
      registry.tick();
      expect(create.createWindow.base_attr[i]).toBe(21);
    }
  });

  it('clamps attribute values at zero when decreasing', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();
    create.createWindow.index = 1;
    create.createWindow.base_attr[0] = 0;

    input.injectKeyDown('ArrowLeft');
    registry.tick();
    expect(create.createWindow.base_attr[0]).toBe(0);
  });

  it('does not change attributes when the name or confirm item is selected', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.index = 0;
    input.injectKeyDown('ArrowRight');
    registry.tick();
    expect(create.createWindow.base_attr[0]).toBe(20);

    create.createWindow.index = 5;
    input.injectKeyDown('ArrowLeft');
    registry.tick();
    expect(create.createWindow.base_attr[3]).toBe(20);
  });

  it('completes creation when confirm is triggered with a valid name and attribute sum of 80', () => {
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
    create.createWindow.index = 5;

    input.injectKeyDown('Enter');
    registry.tick();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect(party.actors.length).toBe(1);
    expect(party.actors[0]?.name).toBe('Hero');
  });

  it('does not complete creation when the name is empty', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.name = '';
    create.createWindow.base_attr = [25, 25, 15, 15];
    create.createWindow.index = 5;

    input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBe(create);
    expect(party.actors.length).toBe(0);
  });

  it('does not complete creation when attributes do not sum to 80', () => {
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
    create.createWindow.index = 5;

    input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBe(create);
    expect(party.actors.length).toBe(0);
  });

  it('does not complete creation when a non-confirm item is selected', () => {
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
    create.createWindow.index = 2;

    input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBe(create);
  });

  it('dispose cleans up without error', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    create.start();
    expect(() => create.dispose()).not.toThrow();
  });
});
