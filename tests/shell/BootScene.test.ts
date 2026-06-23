import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('phaser', () =>
  ({
    default: {
      AUTO: 0,
      Scale: { FIT: 'FIT' },
      Scene: class FakeScene {
        load = { image: vi.fn(), audio: vi.fn() };
        input = { keyboard: { on: vi.fn() } };
        add = { image: vi.fn() };
        textures = {
          get: vi.fn(() => ({
            getSourceImage: () => ({ width: 640, height: 480 }),
          })),
        };
      },
    },
  }));

import { Game_System } from '../../src/data/Game_System';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Temp } from '../../src/data/Game_Temp';
import { BootScene } from '../../src/shell/BootScene';
import { Scene_Title } from '../../src/scenes/Scene_Title';
import { $game_system, $game_actors, $game_party, $game_temp } from '../../src/shell/globals';

const BOOT_CREATE_TIMEOUT_MS = 15_000;

describe('BootScene', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preload registers title image and audio assets from manifest', () => {
    const scene = new BootScene();

    scene.preload();

    expect(scene.load.image).toHaveBeenCalledWith('GmudTitle', 'assets/Titles/GmudTitle.png');
    expect(scene.load.audio).toHaveBeenCalledWith('Cursor', 'assets/audio/SE/Cursor.ogg');
  });

  it('create initializes globals and sets Scene_Title as the current scene', async () => {
    const scene = new BootScene();

    await scene.create();

    expect($game_system).toBeInstanceOf(Game_System);
    expect($game_actors).toBeInstanceOf(Game_Actors);
    expect($game_party).toBeInstanceOf(Game_Party);
    expect($game_temp).toBeInstanceOf(Game_Temp);
    expect(scene.sceneRegistry?.$scene).toBeInstanceOf(Scene_Title);
  }, BOOT_CREATE_TIMEOUT_MS);

  it('create binds the Phaser keyboard to the shared Input instance', async () => {
    const scene = new BootScene();

    await scene.create();

    expect(scene.input.keyboard!.on).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(scene.input.keyboard!.on).toHaveBeenCalledWith('keyup', expect.any(Function));
  }, BOOT_CREATE_TIMEOUT_MS);

  it('update ticks the scene registry', async () => {
    const scene = new BootScene();
    await scene.create();
    const registry = scene.sceneRegistry;
    const tickSpy = vi.spyOn(registry!, 'tick');

    scene.update();

    expect(tickSpy).toHaveBeenCalledTimes(1);
  }, BOOT_CREATE_TIMEOUT_MS);
});
