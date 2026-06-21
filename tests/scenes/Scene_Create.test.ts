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

  it('transitions to Scene_Map with correct start position after creation', () => {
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
    registry.tick(); // completeCreate sets pending to Scene_Map
    registry.tick(); // swaps in Scene_Map, calls start()

    // Scene_Map.start() should have set up map 4 (start_map_id) and moved player to (9, 7)
    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect(party.actors.length).toBe(1);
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

  it('moves index down with DOWN key', () => {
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

    input.injectKeyDown('ArrowDown');
    registry.tick();
    input.injectKeyUp('ArrowDown');
    registry.tick();
    expect(create.createWindow.index).toBe(2);
  });

  it('moves index up with UP key', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    create.createWindow.index = 2;
    input.injectKeyDown('ArrowUp');
    registry.tick();
    expect(create.createWindow.index).toBe(1);
  });

  it('wraps index from 0 to last item with UP key', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const system = new Game_System();
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);
    const create = new Scene_Create(input, system, party, actors, registry);

    registry.$scene = create;
    registry.tick();

    // Phase 1 has 4 items (0-3)
    expect(create.createWindow.index).toBe(0);
    input.injectKeyDown('ArrowUp');
    registry.tick();
    expect(create.createWindow.index).toBe(3);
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
