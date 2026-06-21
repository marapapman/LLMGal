import { describe, expect, it, beforeEach } from 'vitest';
import { Game_Character } from '../../../src/data/map/Game_Character';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Switches } from '../../../src/data/Game_Switches';
import { Game_Variables } from '../../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../../src/data/Game_SelfSwitches';
import { Game_Player } from '../../../src/data/map/Game_Player';
import { Input } from '../../../src/rgss/Input';
import { Game_System } from '../../../src/data/Game_System';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Actors } from '../../../src/data/Game_Actors';
import actorsJson from '../../../public/data/Actors.json';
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
} from '../../../src/shell/globals';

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
  const map = new Game_Map();
  setGameMap(map);
  $game_map.setup(1);
  $game_player.moveto(5, 5);
}

describe('Game_Character', () => {
  beforeEach(() => {
    resetGlobals();
    $game_map.setup(1);
  });

  it('starts at the origin with down direction', () => {
    const character = new Game_Character();

    expect(character.x).toBe(0);
    expect(character.y).toBe(0);
    expect(character.direction).toBe(2);
    expect(character.moving()).toBe(false);
    expect(character.jumping()).toBe(false);
  });

  it('moves down, left, right and up with through enabled', () => {
    const character = new Game_Character();
    character.through = true;

    character.moveDown();
    expect(character.y).toBe(1);
    expect(character.direction).toBe(2);

    character.moveRight();
    expect(character.x).toBe(1);
    expect(character.direction).toBe(6);

    character.moveUp();
    expect(character.y).toBe(0);
    expect(character.direction).toBe(8);

    character.moveLeft();
    expect(character.x).toBe(0);
    expect(character.direction).toBe(4);
  });

  it('sets moving after a move until update catches up', () => {
    const character = new Game_Character();
    character.through = true;

    character.moveDown();

    expect(character.moving()).toBe(true);
    expect(character.realY).toBe(0);

    // move_speed defaults to 4 -> distance 16 per update
    for (let i = 0; i < 10; i += 1) {
      character.update();
    }

    expect(character.realY).toBe(128);
    expect(character.moving()).toBe(false);
  });

  it('jumps to a new coordinate and reports jumping', () => {
    const character = new Game_Character();
    character.through = true;

    character.jump(2, 3);

    expect(character.x).toBe(2);
    expect(character.y).toBe(3);
    expect(character.jumping()).toBe(true);
  });

  it('turns to a fixed direction without moving', () => {
    const character = new Game_Character();

    character.turnTo(8);

    expect(character.direction).toBe(8);
    expect(character.x).toBe(0);
    expect(character.y).toBe(0);
  });

  it('executes a custom move route', () => {
    const character = new Game_Character();
    character.through = true;

    character.moveTypeCustom();
    expect(character.y).toBe(0);

    character.setMoveRoute({
      list: [
        { code: 1, parameters: [] },
        { code: 2, parameters: [] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: false,
    });

    character.moveTypeCustom();
    while (character.moving()) {
      character.update();
    }
    // moveDown(code 1) 执行后朝向为下(2)
    expect(character.direction).toBe(2);

    character.moveTypeCustom();
    while (character.moving()) {
      character.update();
    }
    // moveLeft(code 2) 执行后朝向为左(4)
    expect(character.direction).toBe(4);
  });

  it('advances the animation pattern while moving', () => {
    const character = new Game_Character();
    character.through = true;

    const beforePattern = character.pattern;
    character.moveDown();

    // several updates should cycle the pattern
    for (let i = 0; i < 20; i += 1) {
      character.update();
    }

    expect(character.pattern).not.toBe(beforePattern);
  });
});
