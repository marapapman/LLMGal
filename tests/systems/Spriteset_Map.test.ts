import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { Spriteset_Map } from '../../src/systems/Spriteset_Map';
import { Game_Map } from '../../src/data/map/Game_Map';
import { Game_Player } from '../../src/data/map/Game_Player';
import { Game_Switches } from '../../src/data/Game_Switches';
import { Game_Variables } from '../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../src/data/Game_SelfSwitches';
import { Game_System } from '../../src/data/Game_System';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Input } from '../../src/rgss/Input';
import actorsJson from '../../public/data/Actors.json';
import {
  $game_map,
  $game_player,
  setGameActor,
  setGameMap,
  setGameParty,
  setGamePlayer,
  setGameSelfSwitches,
  setGameSwitches,
  setGameSystem,
  setGameTemp,
  setGameVariables,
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
  $game_map.setup(1);
  $game_player.moveto(5, 5);
}

interface MockLayer {
  x: number;
  y: number;
  setPosition: Mock;
}

interface MockTilemap {
  addTilesetImage: Mock;
  createLayer: Mock;
}

interface MockScene {
  sys: Record<string, unknown>;
  add: { image: Mock };
  make: { tilemap: Mock };
  textures: { get: Mock };
}

function createMockScene() {
  const layers: MockLayer[] = [];
  const tilemap: MockTilemap = {
    addTilesetImage: vi.fn(() => ({ name: 'tileset' })),
    createLayer: vi.fn(() => {
      const layer: MockLayer = {
        x: 0,
        y: 0,
        setPosition: vi.fn((x: number, y: number) => {
          layer.x = x;
          layer.y = y;
        }),
      };
      layers.push(layer);
      return layer;
    }),
  };
  const scene = {
    sys: {},
    add: {
      image: vi.fn((_x: number, _y: number, _key?: string) => ({
        x: 0,
        y: 0,
        depth: 0,
        setPosition: vi.fn(),
        setDepth: vi.fn(),
        setCrop: vi.fn(),
        setOrigin: vi.fn(),
        setScale: vi.fn(),
        setAlpha: vi.fn(),
        setVisible: vi.fn(),
        setTint: vi.fn(),
        setFlipX: vi.fn(),
        setAngle: vi.fn(),
        destroy: vi.fn(),
      })),
    },
    make: { tilemap: vi.fn(() => tilemap) },
    textures: {
      get: vi.fn((key: string) => {
        const width = key === 'MainChar_Boy' ? 128 : 256;
        const height = key === 'MainChar_Boy' ? 192 : 256;
        return { getSourceImage: () => ({ width, height }) };
      }),
    },
  } as unknown as MockScene;
  return { scene, tilemap, layers };
}

describe('Spriteset_Map', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('creates a tilemap with three layers from Game_Map.data', () => {
    const { scene, tilemap, layers } = createMockScene();
    const spriteset = new Spriteset_Map(scene, $game_map);

    expect(scene.make.tilemap).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.any(Array),
        tileWidth: 32,
        tileHeight: 32,
      }),
    );
    expect(tilemap.addTilesetImage).toHaveBeenCalledWith($game_map.tilesetName);
    expect(tilemap.createLayer).toHaveBeenCalledTimes(3);
    expect(spriteset.layers.length).toBe(3);
    expect(layers.length).toBe(3);
  });

  it('creates one character sprite per event plus one for the player', () => {
    const { scene } = createMockScene();
    const spriteset = new Spriteset_Map(scene, $game_map);

    expect(spriteset.characterSprites.length).toBe($game_map.events.size + 1);
  });

  it('scrolls layers to follow the player after update', () => {
    const { scene, layers } = createMockScene();
    const spriteset = new Spriteset_Map(scene, $game_map);

    $game_player.center(10, 10);
    spriteset.update();

    const expectedX = -$game_map.displayX / 4;
    const expectedY = -$game_map.displayY / 4;
    for (const layer of layers) {
      expect(layer.setPosition).toHaveBeenCalledWith(expectedX, expectedY);
      expect(layer.x).toBe(expectedX);
      expect(layer.y).toBe(expectedY);
    }
  });

  it('does not create a panorama sprite when the map has no panorama', () => {
    const { scene } = createMockScene();
    const spriteset = new Spriteset_Map(scene, $game_map);

    expect($game_map.panoramaName).toBe('');
    expect(spriteset.panorama).toBeUndefined();
  });

  it('creates a panorama sprite when the map has a panorama', () => {
    const { scene } = createMockScene();
    const fakeMap = {
      data: [[[]]],
      width: 20,
      height: 15,
      displayX: 0,
      displayY: 0,
      tilesetName: 'Gmud_Tile',
      panoramaName: 'Clouds',
      panoramaHue: 0,
      events: new Map(),
    } as unknown as Game_Map;

    const spriteset = new Spriteset_Map(scene, fakeMap);

    expect(spriteset.panorama).toBeDefined();
    expect(scene.add.image).toHaveBeenCalledWith(0, 0, 'Clouds');
  });
});
