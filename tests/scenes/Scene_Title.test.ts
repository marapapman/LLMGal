import { describe, it, expect, vi } from 'vitest';
import { Input } from '../../src/rgss/Input';
import { Game_System } from '../../src/data/Game_System';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Actors } from '../../src/data/Game_Actors';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Scene_Title } from '../../src/scenes/Scene_Title';
import { Scene_Begin } from '../../src/scenes/Scene_Begin';
import { Graphics } from '../../src/rgss/Graphics';
import actorsJson from '../../public/data/Actors.json';

function makeTitleDeps() {
  const input = new Input();
  const system = new Game_System();
  const actors = new Game_Actors(actorsJson);
  const party = new Game_Party(actors);
  const registry = new SceneRegistry(new Graphics(), input);
  return { input, system, actors, party, registry };
}

describe('Scene_Title', () => {
  it('creates a command window with 3 items and cursor at index 0', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const title = new Scene_Title(input, system, registry, party, actors);
    title.start();

    expect(title.commandWindow.item_max).toBe(3);
    expect(title.commandWindow.index).toBe(0);
    expect(title.commandWindow.get_command_name(0)).toBe('新游戏');
    expect(title.commandWindow.get_command_name(1)).toBe('继续');
    expect(title.commandWindow.get_command_name(2)).toBe('退出');
  });

  it('disables the continue command', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const title = new Scene_Title(input, system, registry, party, actors);
    title.start();

    expect(title.commandWindow.is_enabled(1)).toBe(false);
  });

  it('plays the title BGM on start', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const spy = vi.spyOn(system, 'bgmPlay');
    const title = new Scene_Title(input, system, registry, party, actors);
    title.start();

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('switches to Scene_Begin when selecting 新游戏 and pressing C', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const title = new Scene_Title(input, system, registry, party, actors);

    registry.$scene = title;
    registry.tick();

    input.injectKeyDown('Enter');
    registry.tick();
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Begin);
  });

  it('sets $scene to null when selecting 退出 and pressing C', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const title = new Scene_Title(input, system, registry, party, actors);

    registry.$scene = title;
    registry.tick();

    title.commandWindow.index = 2;
    input.injectKeyDown('Enter');
    registry.tick();
    registry.tick();

    expect(registry.$scene).toBeNull();
  });

  it('does not switch scene when selecting the disabled 继续 command', () => {
    const { input, system, actors, party, registry } = makeTitleDeps();
    const title = new Scene_Title(input, system, registry, party, actors);

    registry.$scene = title;
    registry.tick();

    title.commandWindow.index = 1;
    input.injectKeyDown('Enter');
    registry.tick();

    expect(registry.$scene).toBe(title);
  });
});
