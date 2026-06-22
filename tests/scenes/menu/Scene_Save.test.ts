import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Input } from '../../../src/rgss/Input';
import { Graphics } from '../../../src/rgss/Graphics';
import { Game_Switches } from '../../../src/data/Game_Switches';
import { Game_Variables } from '../../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../../src/data/Game_SelfSwitches';
import { Game_System } from '../../../src/data/Game_System';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { Game_Screen } from '../../../src/data/Game_Screen';
import { Game_Actors } from '../../../src/data/Game_Actors';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Player } from '../../../src/data/map/Game_Player';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Save } from '../../../src/scenes/menu/Scene_Save';
import { Scene_Map } from '../../../src/scenes/Scene_Map';
import actorsJson from '../../../public/data/Actors.json';
import * as save from '../../../src/shell/save';
const { clearAllSaves } = save;
import {
  $input,
  $game_party,
  $game_actors,
  $game_map,
  $game_player,
  setGameSystem,
  setGameTemp,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameScreen,
  setGameActors,
  setGameActor,
  setGameParty,
  setGameMap,
  setGamePlayer,
  setInput,
} from '../../../src/shell/globals';

function resetGlobals(): void {
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  setGameScreen(new Game_Screen());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameActor(actors.get(1)!);
  setGameParty(new Game_Party(actors));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
  $game_map.setup(1);
  $game_player.moveto(5, 5);
  setInput(new Input());
}

describe('Scene_Save', () => {
  beforeEach(() => {
    resetGlobals();
    clearAllSaves();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a save slot command window with 3 slots', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Save($input, registry, $game_party, $game_actors);
    scene.start();

    expect(scene.commandWindow.item_max).toBe(3);
    expect(scene.commandWindow.get_command_name(0)).toContain('存档 1');
    expect(scene.commandWindow.get_command_name(1)).toContain('存档 2');
    expect(scene.commandWindow.get_command_name(2)).toContain('存档 3');
  });

  it('saves the selected slot and returns to the map when confirming', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Save($input, registry, $game_party, $game_actors);
    registry.$scene = scene;
    const saveSpy = vi.spyOn(save, 'saveGame');
    registry.tick();

    scene.commandWindow.index = 1;
    $input.injectKeyDown('Enter');
    registry.tick();

    expect(saveSpy).toHaveBeenCalledWith(2);
    expect(registry.$scene).toBeInstanceOf(Scene_Map);
  });

  it('returns to the map when pressing B', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Save($input, registry, $game_party, $game_actors);
    registry.$scene = scene;
    registry.tick();

    $input.injectKeyDown('Escape');
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
  });
});
