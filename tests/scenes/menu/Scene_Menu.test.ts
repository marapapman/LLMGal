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
import { Scene_Map } from '../../../src/scenes/Scene_Map';
import { Scene_Menu } from '../../../src/scenes/menu/Scene_Menu';
import { Scene_Save } from '../../../src/scenes/menu/Scene_Save';
import { Scene_Title } from '../../../src/scenes/Scene_Title';
import actorsJson from '../../../public/data/Actors.json';
import {
  $game_temp,
  $game_actors,
  $game_party,
  $input,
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
  setInput(new Input());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameActor(actors.get(1)!);
  setGameParty(new Game_Party(actors));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
}

async function waitForSceneName(
  registry: SceneRegistry,
  expectedName: string,
): Promise<void> {
  for (let i = 0; i < 100; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    registry.tick();
    if (registry.$scene?.sceneName === expectedName) {
      return;
    }
  }
}

describe('Scene_Menu', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('opens from Scene_Map when B is pressed and clears menuCalling when B is pressed again', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const mapScene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = mapScene;
    registry.tick();

    $input.injectKeyDown('Escape');
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Menu);
    expect($game_temp.menuCalling).toBe(false);

    $input.injectKeyDown('Escape');
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Map);
    expect($game_temp.menuCalling).toBe(false);
  });

  it('creates a command window with menu commands including practice', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const menu = new Scene_Menu($input, registry, $game_party, $game_actors);
    menu.start();

    expect(menu.commandWindow.item_max).toBe(7);
    expect(menu.commandWindow.get_command_name(0)).toBe('物品');
    expect(menu.commandWindow.get_command_name(1)).toBe('技能');
    expect(menu.commandWindow.get_command_name(2)).toBe('装备');
    expect(menu.commandWindow.get_command_name(3)).toBe('状态');
    expect(menu.commandWindow.get_command_name(4)).toBe('存档');
    expect(menu.commandWindow.get_command_name(5)).toBe('退出');
    expect(menu.commandWindow.get_command_name(6)).toBe('练功');
  });

  it('opens the save scene when selecting 存档 and pressing C', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const menu = new Scene_Menu($input, registry, $game_party, $game_actors);
    registry.$scene = menu;
    registry.tick();

    menu.commandWindow.index = 4;
    $input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Save);
  });

  it('opens item, skill, equip and status scenes from command indexes', async () => {
    await Promise.all([
      import('../../../src/scenes/menu/Scene_Item'),
      import('../../../src/scenes/menu/Scene_Skill'),
      import('../../../src/scenes/menu/Scene_Status'),
      import('../../../src/scenes/Scene_Practice'),
    ]);
    const cases = [
      { index: 0, expectedName: 'Scene_Item' },
      { index: 1, expectedName: 'Scene_Skill' },
      { index: 2, expectedName: 'Scene_Item' },
      { index: 3, expectedName: 'Scene_Status' },
      { index: 6, expectedName: 'Scene_Practice' },
    ];

    for (const testCase of cases) {
      resetGlobals();
      const registry = new SceneRegistry(new Graphics(), $input);
      const menu = new Scene_Menu($input, registry, $game_party, $game_actors);
      registry.$scene = menu;
      registry.tick();

      menu.commandWindow.index = testCase.index;
      $input.injectKeyDown('Enter');
      registry.tick();
      $input.injectKeyUp('Enter');
      $input.update();
      await waitForSceneName(registry, testCase.expectedName);

      expect(registry.$scene?.sceneName).toBe(testCase.expectedName);
    }
  });

  it('returns to title when selecting 退出', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const menu = new Scene_Menu($input, registry, $game_party, $game_actors);
    registry.$scene = menu;
    registry.tick();

    menu.commandWindow.index = 5;
    $input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Title);
  });

  it('ignores confirm input after the command window has been disposed', () => {
    const registry = new SceneRegistry(new Graphics(), $input);
    const menu = new Scene_Menu($input, registry, $game_party, $game_actors);
    registry.$scene = menu;
    registry.tick();

    menu.dispose();
    $input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBe(menu);
  });
});
