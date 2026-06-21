import { describe, it, expect, beforeEach } from 'vitest';
import { Input } from '../../../src/rgss/Input';
import { Graphics } from '../../../src/rgss/Graphics';
import { Game_System } from '../../../src/data/Game_System';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { Game_Switches } from '../../../src/data/Game_Switches';
import { Game_Variables } from '../../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../../src/data/Game_SelfSwitches';
import { Game_Screen } from '../../../src/data/Game_Screen';
import { Game_Actors } from '../../../src/data/Game_Actors';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Player } from '../../../src/data/map/Game_Player';
import { SceneRegistry } from '../../../src/scenes/scene-registry';
import { Scene_Status } from '../../../src/scenes/menu/Scene_Status';
import actorsJson from '../../../public/data/Actors.json';
import {
  $game_actors,
  $game_party,
  $input,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameSystem,
  setGameTemp,
  setGameScreen,
  setGameActors,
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
  setInput(new Input());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameParty(new Game_Party(actors));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
}

describe('Scene_Status', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('displays the first party actor attributes', () => {
    const actor = $game_actors.get(1);
    if (!actor) throw new Error('actor 1 not found');
    actor.name = 'TestHero';
    $game_party.addActor(1);

    const registry = new SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Status($input, registry, $game_party, $game_actors);
    scene.start();

    const text = scene.statusWindow.contents.textOps.map((op) => op.text).join('\n');
    expect(text).toContain(actor.name);
    expect(text).toContain(String(actor.level));
    expect(text).toContain(String(actor.hp));
    expect(text).toContain(String(actor.sp));
  });

  it('returns to Scene_Menu when B is pressed', () => {
    const input = new Input();
    const registry = new SceneRegistry(new Graphics(), input);
    const scene = new Scene_Status(input, registry, $game_party, $game_actors);
    scene.start();

    input.injectKeyDown('Escape');
    scene.update();
    registry.tick();

    expect(registry.$scene?.constructor.name).toBe('Scene_Menu');
  });
});
