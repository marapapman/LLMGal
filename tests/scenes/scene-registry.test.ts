import { describe, it, expect, beforeEach } from 'vitest';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Scene_Map } from '../../src/scenes/Scene_Map';
import { Scene_Battle } from '../../src/scenes/battle/Scene_Battle';
import { Graphics } from '../../src/rgss/Graphics';
import { Input } from '../../src/rgss/Input';
import { Game_Switches } from '../../src/data/Game_Switches';
import { Game_Variables } from '../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../src/data/Game_SelfSwitches';
import { Game_System } from '../../src/data/Game_System';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Screen } from '../../src/data/Game_Screen';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Map } from '../../src/data/map/Game_Map';
import { Game_Player } from '../../src/data/map/Game_Player';
import actorsJson from '../../public/data/Actors.json';
import {
  $game_temp,
  $game_party,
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
} from '../../src/shell/globals';

function resetGlobals(): void {
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  setGameScreen(new Game_Screen());
  setInput(new Input());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameActor(actors.get(1)!);
  setGameParty(new Game_Party(actors));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
  $game_party.addActor(1);
}

describe('SceneRegistry', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('switches to Scene_Battle when battleCalling is true', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const mapScene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = mapScene;
    registry.tick();

    $game_temp.battleCalling = true;
    $game_temp.battleTroopId = 3;
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Battle);
    expect($game_temp.battleCalling).toBe(false);
  });

  it('does not switch to Scene_Battle when no battle is calling', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const mapScene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = mapScene;
    registry.tick();

    registry.tick();

    expect(registry.$scene).toBe(mapScene);
  });
});
