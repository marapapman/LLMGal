import { describe, expect, it, beforeEach, vi } from 'vitest';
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
  $game_switches,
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

  it('locks facing the player and unlocks to the prelock direction', () => {
    const character = new Game_Character();
    character.moveto(5, 6);
    character.turnDown();

    character.lock();
    expect(character.isLocked()).toBe(true);
    expect(character.direction).toBe(8);

    character.unlock();
    expect(character.isLocked()).toBe(false);
    expect(character.direction).toBe(2);
  });

  it('calculates screen position, z and bush depth from map display state', () => {
    const character = new Game_Character();
    character.moveto(2, 3);

    expect(character.screenX()).toBe(80);
    expect(character.screenY()).toBe(128);
    expect(character.screenZ()).toBe(128);
    expect(character.terrainTag()).toBe($game_map.terrainTag(2, 3));

    character.alwaysOnTop = true;
    expect(character.screenZ()).toBe(999);
    expect(character.bushDepth()).toBe(0);
  });

  it('moves diagonally, forward and backward while preserving direction rules', () => {
    const character = new Game_Character();
    character.through = true;
    character.moveto(5, 5);

    character.turnRight();
    character.moveLowerLeft();
    expect({ x: character.x, y: character.y, direction: character.direction }).toEqual({
      x: 4,
      y: 6,
      direction: 4,
    });

    character.moveUpperRight();
    expect({ x: character.x, y: character.y, direction: character.direction }).toEqual({
      x: 5,
      y: 5,
      direction: 6,
    });

    character.moveForward();
    expect(character.x).toBe(6);
    character.moveBackward();
    expect(character.x).toBe(5);
    expect(character.direction).toBe(6);
  });

  it('moves toward and away from the player on the dominant axis', () => {
    const character = new Game_Character();
    character.through = true;
    character.moveto(8, 5);

    character.moveTowardPlayer();
    expect(character.x).toBe(7);

    while (character.moving()) {
      character.update();
    }
    character.moveAwayFromPlayer();
    expect(character.x).toBe(8);
  });

  it('uses deterministic random movement and turns', () => {
    const randomSpy = vi.spyOn(Math, 'random');
    const character = new Game_Character();
    character.through = true;
    character.moveto(5, 5);

    randomSpy.mockReturnValue(0.7);
    character.moveRandom();
    expect(character.x).toBe(6);

    randomSpy.mockReturnValue(0.2);
    character.turnRightOrLeft90();
    expect(character.direction).toBe(2);

    randomSpy.mockReturnValue(0.99);
    character.turnRandom();
    expect(character.direction).toBe(2);
    randomSpy.mockRestore();
  });

  it('executes non-movement move route commands', () => {
    const character = new Game_Character();
    character.setMoveRoute({
      list: [
        { code: 27, parameters: [3] },
        { code: 28, parameters: [4] },
        { code: 29, parameters: [5] },
        { code: 30, parameters: [4] },
        { code: 32, parameters: [] },
        { code: 33, parameters: [] },
        { code: 35, parameters: [] },
        { code: 37, parameters: [] },
        { code: 39, parameters: [] },
        { code: 41, parameters: ['Hero', 2, 4, 1] },
        { code: 42, parameters: [128] },
        { code: 43, parameters: [1] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });

    character.moveTypeCustom();

    expect($game_switches.isOn(3)).toBe(true);
    expect($game_switches.isOn(4)).toBe(false);
    expect($game_map.needRefresh).toBe(true);
    expect(character.moveSpeed).toBe(5);
    expect(character.moveFrequency).toBe(4);
    expect(character.walkAnime).toBe(false);
    expect(character.stepAnime).toBe(true);
    expect(character.directionFix).toBe(true);
    expect(character.through).toBe(true);
    expect(character.alwaysOnTop).toBe(true);
    expect(character.characterName).toBe('Hero');
    expect(character.characterHue).toBe(2);
    expect(character.direction).toBe(4);
    expect(character.pattern).toBe(1);
    expect(character.opacity).toBe(128);
    expect(character.blendType).toBe(1);
  });

  it('executes move route commands that disable character flags', () => {
    const character = new Game_Character();
    character.walkAnime = false;
    character.stepAnime = true;
    character.directionFix = true;
    character.through = true;
    character.alwaysOnTop = true;
    character.setMoveRoute({
      list: [
        { code: 31, parameters: [] },
        { code: 34, parameters: [] },
        { code: 36, parameters: [] },
        { code: 38, parameters: [] },
        { code: 40, parameters: [] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });

    character.moveTypeCustom();

    expect(character.walkAnime).toBe(true);
    expect(character.stepAnime).toBe(false);
    expect(character.directionFix).toBe(false);
    expect(character.through).toBe(false);
    expect(character.alwaysOnTop).toBe(false);
  });

  it('keeps a blocked non-skippable move route on the same command', () => {
    const character = new Game_Character();
    character.moveto(0, 0);
    character.setMoveRoute({
      list: [
        { code: 4, parameters: [] },
        { code: 27, parameters: [6] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: false,
    });

    character.moveTypeCustom();
    character.moveTypeCustom();

    expect(character.direction).toBe(8);
    expect(character.y).toBe(0);
    expect($game_switches.isOn(6)).toBe(false);
  });

  it('advances a blocked skippable move route to the next command', () => {
    const character = new Game_Character();
    character.moveto(0, 0);
    character.setMoveRoute({
      list: [
        { code: 4, parameters: [] },
        { code: 27, parameters: [7] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });

    character.moveTypeCustom();
    character.moveTypeCustom();

    expect(character.direction).toBe(8);
    expect(character.y).toBe(0);
    expect($game_switches.isOn(7)).toBe(true);
  });

  it('waits during a forced move route before continuing', () => {
    const character = new Game_Character();
    character.forceMoveRoute({
      list: [
        { code: 15, parameters: [2] },
        { code: 27, parameters: [8] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });

    for (let i = 0; i < 3; i += 1) {
      character.update();
      expect($game_switches.isOn(8)).toBe(false);
    }

    character.update();

    expect($game_switches.isOn(8)).toBe(true);
  });

  it('restores the original custom route after a forced route finishes', () => {
    const character = new Game_Character();
    character.setMoveRoute({
      list: [
        { code: 16, parameters: [] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });

    character.forceMoveRoute({
      list: [
        { code: 18, parameters: [] },
        { code: 0, parameters: [] },
      ],
      repeat: false,
      skippable: true,
    });
    expect(character.direction).toBe(6);

    character.moveTypeCustom();
    character.moveTypeCustom();

    expect(character.direction).toBe(2);
  });
});
