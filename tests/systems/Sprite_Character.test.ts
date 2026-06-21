import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Sprite_Character } from '../../src/systems/Sprite_Character';
import { Game_Character } from '../../src/data/map/Game_Character';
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

function createMockScene() {
  return {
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
    make: { tilemap: vi.fn() },
    textures: {
      get: vi.fn((key: string) => {
        const isCharacter = key === 'Actor1' || key === 'MainChar_Boy';
        const width = isCharacter ? 128 : 256;
        const height = isCharacter ? 192 : 256;
        return { getSourceImage: () => ({ width, height }) };
      }),
    },
  } as unknown;
}

describe('Sprite_Character', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('syncs sprite position to character screen coordinates', () => {
    const scene = createMockScene();
    $game_player.refresh();
    const spriteChar = new Sprite_Character(scene, $game_player);
    spriteChar.update();

    expect(spriteChar.sprite.x).toBe($game_player.screenX());
    expect(spriteChar.sprite.y).toBe($game_player.screenY());
  });

  it('sets src_rect from direction and pattern for character sheets', () => {
    const scene = createMockScene();
    const character = new Game_Character();
    character.characterName = 'Actor1';
    character.direction = 4;
    character.pattern = 2;
    character.moveto(5, 5);

    const spriteChar = new Sprite_Character(scene, character);
    spriteChar.update();

    expect(spriteChar.sprite.src_rect.x).toBe(2 * 32);
    expect(spriteChar.sprite.src_rect.y).toBe(1 * 48);
    expect(spriteChar.sprite.src_rect.width).toBe(32);
    expect(spriteChar.sprite.src_rect.height).toBe(48);
  });

  it('uses a 32x32 src_rect and bottom origin for tile graphics', () => {
    const scene = createMockScene();
    const character = new Game_Character();
    character.tileId = 400;
    character.moveto(5, 5);

    const spriteChar = new Sprite_Character(scene, character);
    spriteChar.update();

    expect(spriteChar.sprite.src_rect.width).toBe(32);
    expect(spriteChar.sprite.src_rect.height).toBe(32);
    expect(spriteChar.sprite.ox).toBe(16);
    expect(spriteChar.sprite.oy).toBe(32);
  });

  it('hides the sprite when the character is transparent', () => {
    const scene = createMockScene();
    const character = new Game_Character();
    character.characterName = 'Actor1';
    character.transparent = true;
    character.moveto(5, 5);

    const spriteChar = new Sprite_Character(scene, character);
    spriteChar.update();

    expect(spriteChar.sprite.visible).toBe(false);
  });

  it('does not crash when scene is undefined', () => {
    const character = new Game_Character();
    character.moveto(5, 5);

    expect(() => new Sprite_Character(undefined, character)).not.toThrow();
    const spriteChar = new Sprite_Character(undefined, character);
    expect(() => spriteChar.update()).not.toThrow();
    expect(() => spriteChar.dispose()).not.toThrow();
  });
});
