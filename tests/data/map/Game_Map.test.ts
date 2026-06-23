import { describe, expect, it, beforeEach } from 'vitest';
import { Game_Map, type MapEventData } from '../../../src/data/map/Game_Map';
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
  $game_temp,
  $input,
  setDebug,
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
  setDebug(false);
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

function makeBadmanEvent(): MapEventData {
  return {
    id: 0,
    name: '赵梅',
    x: 2,
    y: 3,
    pages: [
      {
        condition: {
          switch1_valid: false,
          switch1_id: 0,
          switch2_valid: false,
          switch2_id: 0,
          variable_valid: false,
          variable_id: 0,
          variable_value: 0,
          self_switch_valid: false,
          self_switch_ch: '',
        },
        graphic: {
          tile_id: 0,
          character_name: 'Bad_Woman',
          character_hue: 0,
          direction: 2,
          pattern: 0,
          opacity: 255,
          blend_type: 0,
        },
        move_type: 0,
        move_speed: 3,
        move_frequency: 3,
        move_route: {
          list: [{ code: 0, parameters: [] }],
          repeat: true,
          skippable: false,
        },
        walk_anime: true,
        step_anime: false,
        direction_fix: false,
        through: false,
        always_on_top: false,
        trigger: 0,
        list: [
          { code: 355, indent: 0, parameters: ['$scene=Scene_Event.new(0,198)'] },
          { code: 0, indent: 0, parameters: [] },
        ],
      },
    ],
  };
}

function expectedTilePassable(
  gameMap: Game_Map,
  x: number,
  y: number,
  d: number,
): boolean {
  if (!gameMap.valid(x, y)) {
    return false;
  }
  const bit = d === 0 || d === 10 ? 0 : (1 << (d / 2 - 1)) & 0x0f;
  for (const z of [2, 1, 0]) {
    const tileId = gameMap.data[z][y][x];
    const passage = gameMap.passages[tileId] ?? 0;
    if ((passage & bit) !== 0) {
      return false;
    }
    if ((passage & 0x0f) === 0x0f) {
      return false;
    }
    if ((gameMap.priorities[tileId] ?? 0) === 0) {
      return true;
    }
  }
  return true;
}

function hasEventAt(x: number, y: number): boolean {
  for (const event of $game_map.events.values()) {
    if (event.x === x && event.y === y) {
      return true;
    }
  }
  return false;
}

function findPassableDown(gameMap: Game_Map): { x: number; y: number } {
  for (let y = 1; y < gameMap.height - 2; y += 1) {
    for (let x = 1; x < gameMap.width - 2; x += 1) {
      if (
        !hasEventAt(x, y) &&
        !hasEventAt(x, y + 1) &&
        expectedTilePassable(gameMap, x, y, 2) &&
        expectedTilePassable(gameMap, x, y + 1, 8)
      ) {
        return { x, y };
      }
    }
  }
  throw new Error('no passable downward coordinate found');
}

function findBlockedDown(gameMap: Game_Map): { x: number; y: number } {
  for (let y = 1; y < gameMap.height - 2; y += 1) {
    for (let x = 1; x < gameMap.width - 2; x += 1) {
      if (
        !hasEventAt(x, y) &&
        !hasEventAt(x, y + 1) &&
        !expectedTilePassable(gameMap, x, y, 2)
      ) {
        return { x, y };
      }
    }
  }
  throw new Error('no blocked downward coordinate found');
}

describe('Game_Map', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('loads Map001 width, height and events from JSON', () => {
    $game_map.setup(1);

    expect($game_map.width).toBe(40);
    expect($game_map.height).toBe(40);
    expect($game_map.events.size).toBeGreaterThan(0);
  });

  it('injects the active wanted badman event on the wanted map only', () => {
    $game_temp.badmanPlace = 3;
    $game_temp.badMan = makeBadmanEvent();

    $game_map.setup(3);

    const badman = [...$game_map.events.values()].find(
      (event) => event.characterName === 'Bad_Woman',
    );
    expect(badman).toBeDefined();
    expect(badman?.id).toBeGreaterThan(0);
    expect(badman?.x).toBe(2);
    expect(badman?.y).toBe(3);
    expect(badman?.list[0].parameters).toEqual(['$scene=Scene_Event.new(0,198)']);

    $game_map.setup(4);

    expect([...$game_map.events.values()].some(
      (event) => event.characterName === 'Bad_Woman',
    )).toBe(false);
  });

  it('keeps display coordinates scaled by 128 and initialised to zero', () => {
    $game_map.setup(1);

    expect($game_map.displayX).toBe(0);
    expect($game_map.displayY).toBe(0);
  });

  it('loads autotile names from the tileset', () => {
    $game_map.setup(1);

    expect(Array.isArray($game_map.autotileNames)).toBe(true);
    expect($game_map.autotileNames.length).toBeGreaterThan(0);
  });

  it('reports passable for a walkable tile and blocked for a solid tile', () => {
    $game_map.setup(1);

    const passableCoord = findPassableDown($game_map);
    expect($game_map.passable(passableCoord.x, passableCoord.y, 2)).toBe(true);

    const blockedCoord = findBlockedDown($game_map);
    expect($game_map.passable(blockedCoord.x, blockedCoord.y, 2)).toBe(false);
  });

  it('can scroll display coordinates within map bounds', () => {
    $game_map.setup(1);

    $game_map.scrollDown(256);
    expect($game_map.displayY).toBe(256);

    $game_map.scrollRight(256);
    expect($game_map.displayX).toBe(256);

    $game_map.scrollUp(128);
    expect($game_map.displayY).toBe(128);

    $game_map.scrollLeft(128);
    expect($game_map.displayX).toBe(128);
  });

  it('returns terrain tag 0 for normal ground on Map001', () => {
    $game_map.setup(1);

    expect($game_map.terrainTag(0, 0)).toBe(0);
  });
});

describe('Game_Player', () => {
  beforeEach(() => {
    resetGlobals();
    $game_map.setup(1);
  });

  it('moves down when the tile below is passable', () => {
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);
    const beforeY = $game_player.y;

    $input.injectKeyDown('ArrowDown');
    $input.update();
    $game_player.update();

    expect($game_player.y).toBe(beforeY + 1);
    expect($game_player.direction).toBe(2);
  });

  it('does not move down when blocked by a solid tile', () => {
    const coord = findBlockedDown($game_map);
    $game_player.moveto(coord.x, coord.y);
    const beforeY = $game_player.y;

    $input.injectKeyDown('ArrowDown');
    $input.update();
    $game_player.update();

    expect($game_player.y).toBe(beforeY);
  });

  it('performs a transfer to a new map', () => {
    $game_temp.playerTransferring = true;
    $game_temp.playerNewMapId = 2;
    $game_temp.playerNewX = 3;
    $game_temp.playerNewY = 4;
    $game_temp.playerNewDirection = 6;

    $game_player.performTransfer();

    expect($game_map.mapId).toBe(2);
    expect($game_player.x).toBe(3);
    expect($game_player.y).toBe(4);
    expect($game_player.direction).toBe(6);
    expect($game_temp.playerTransferring).toBe(false);
  });

  it('centers the map display around the player', () => {
    $game_player.center(10, 10);

    expect($game_map.displayX).toBeGreaterThan(0);
    expect($game_map.displayY).toBeGreaterThan(0);
  });

  it('generates a positive encounter count', () => {
    $game_player.makeEncounterCount();

    expect($game_player.encounterCount).toBeGreaterThan(0);
  });

  it('sets battle calling flag when encounter count reaches zero after moving', () => {
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);
    ($game_player as unknown as { _encounterCount: number })._encounterCount = 1;

    $input.injectKeyDown('ArrowDown');
    $input.update();
    $game_player.update();
    $input.injectKeyUp('ArrowDown');
    $input.update();

    while ($game_player.moving()) {
      $game_player.update();
    }

    expect($game_temp.battleCalling).toBe(true);
    expect($game_temp.battleTroopId).toBeGreaterThan(0);
    expect($game_temp.battleCanEscape).toBe(true);
  });

  it('does not trigger battle in debug mode while holding CTRL', () => {
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);
    ($game_player as unknown as { _encounterCount: number })._encounterCount = 1;

    setDebug(true);
    $input.injectKeyDown('ControlLeft');
    $input.update();
    $input.injectKeyDown('ArrowDown');
    $input.update();
    $game_player.update();
    $input.injectKeyUp('ArrowDown');
    $input.update();

    while ($game_player.moving()) {
      $game_player.update();
    }

    expect($game_temp.battleCalling).toBe(false);
    setDebug(false);
  });
});
