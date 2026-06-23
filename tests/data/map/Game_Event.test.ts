import { describe, expect, it, beforeEach, vi } from 'vitest';
import { Game_Map } from '../../../src/data/map/Game_Map';
import { Game_Event } from '../../../src/data/map/Game_Event';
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
  $game_self_switches,
  $game_switches,
  $game_system,
  $game_variables,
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

function makePage(overrides: {
  condition?: Record<string, unknown>;
  graphic?: Record<string, unknown>;
  trigger?: number;
  list?: { code: number; parameters: unknown[] }[];
  through?: boolean;
}): Record<string, unknown> {
  return {
    condition: {
      switch1_valid: false,
      switch1_id: 1,
      switch2_valid: false,
      switch2_id: 1,
      variable_valid: false,
      variable_id: 1,
      variable_value: 0,
      self_switch_valid: false,
      self_switch_ch: 'A',
      ...(overrides.condition ?? {}),
    },
    graphic: {
      tile_id: 0,
      character_name: '',
      character_hue: 0,
      direction: 2,
      pattern: 0,
      opacity: 255,
      blend_type: 0,
      ...(overrides.graphic ?? {}),
    },
    move_type: 0,
    move_speed: 3,
    move_frequency: 3,
    move_route: {
      list: [{ code: 0, parameters: [] }],
      skippable: false,
      repeat: true,
    },
    walk_anime: true,
    step_anime: false,
    direction_fix: false,
    through: overrides.through ?? false,
    always_on_top: false,
    trigger: overrides.trigger ?? 0,
    list: overrides.list ?? [{ code: 0, parameters: [] }],
  };
}

function firstPassableCoord(): { x: number; y: number } {
  for (let y = 0; y < $game_map.height; y += 1) {
    for (let x = 0; x < $game_map.width; x += 1) {
      if ($game_map.passable(x, y, 0)) {
        return { x, y };
      }
    }
  }
  throw new Error('no passable coordinate found');
}

describe('Game_Event', () => {
  beforeEach(() => {
    resetGlobals();
    $game_map.setup(1);
  });

  it('selects the default page when no switch condition is met', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [
        makePage({ trigger: 0, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] }),
        makePage({
          condition: { switch1_valid: true, switch1_id: 5 },
          trigger: 1,
          list: [{ code: 102, parameters: [] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never);

    expect(event.trigger).toBe(0);
    expect(event.page).not.toBeNull();
    expect(event.list).toHaveLength(2);
  });

  it('selects the conditional page when the switch is on', () => {
    $game_switches.set(5, true);

    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [
        makePage({ trigger: 0, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] }),
        makePage({
          condition: { switch1_valid: true, switch1_id: 5 },
          trigger: 1,
          list: [{ code: 102, parameters: [] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never);

    expect(event.trigger).toBe(1);
    expect(event.list?.[0]?.code).toBe(102);
  });

  it('selects switch2, variable, and self-switch pages only when their conditions pass', () => {
    const eventData = {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [
        makePage({ trigger: 0, list: [{ code: 101, parameters: ['default'] }, { code: 0, parameters: [] }] }),
        makePage({
          condition: { switch2_valid: true, switch2_id: 6 },
          trigger: 1,
          list: [{ code: 102, parameters: ['switch2'] }, { code: 0, parameters: [] }],
        }),
        makePage({
          condition: { variable_valid: true, variable_id: 7, variable_value: 3 },
          trigger: 2,
          list: [{ code: 103, parameters: ['variable'] }, { code: 0, parameters: [] }],
        }),
        makePage({
          condition: { self_switch_valid: true, self_switch_ch: 'B' },
          trigger: 3,
          list: [{ code: 104, parameters: ['self'] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never;

    const event = new Game_Event(1, eventData);
    expect(event.list?.[0]?.code).toBe(101);

    $game_switches.set(6, true);
    event.refresh();
    expect(event.list?.[0]?.code).toBe(102);

    $game_variables.set(7, 3);
    event.refresh();
    expect(event.list?.[0]?.code).toBe(103);

    $game_self_switches.set('1,99,B', true);
    event.refresh();
    expect(event.list?.[0]?.code).toBe(104);
    expect(event.starting).toBe(true);
  });

  it('clears event state when no page conditions are met or the event is erased', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [
        makePage({
          condition: { switch1_valid: true, switch1_id: 5 },
          graphic: { character_name: 'Hero', direction: 4, pattern: 2 },
          trigger: 1,
          list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never);

    expect(event.page).toBeNull();
    expect(event.characterName).toBe('');
    expect(event.through).toBe(true);
    expect(event.trigger).toBe(0);
    expect(event.list).toEqual([]);

    $game_switches.set(5, true);
    event.refresh();
    expect(event.page).not.toBeNull();
    expect(event.characterName).toBe('Hero');
    expect(event.direction).toBe(4);

    event.erase();

    expect(event.erased).toBe(true);
    expect(event.page).toBeNull();
    expect(event.characterName).toBe('');
    expect(event.through).toBe(true);
  });

  it('starts only when the command list has more than the terminator', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [makePage({ list: [{ code: 0, parameters: [] }] })],
    } as never);

    event.start();
    expect(event.starting).toBe(false);

    const event2 = new Game_Event(1, {
      id: 100,
      name: 'test2',
      x: 5,
      y: 5,
      pages: [makePage({ list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    event2.start();
    expect(event2.starting).toBe(true);
  });

  it('triggers on contact when the player steps onto the event tile', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [makePage({ trigger: 1, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    $game_player.moveto(5, 5);
    event.checkEventTriggerTouch(5, 5);

    expect(event.starting).toBe(true);
  });

  it('does not trigger on contact for the action trigger', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [makePage({ trigger: 0, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    $game_player.moveto(5, 5);
    event.checkEventTriggerTouch(5, 5);

    expect(event.starting).toBe(false);
  });

  it('reports over-trigger only for passable events without blocking graphics', () => {
    const coord = firstPassableCoord();
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: coord.x,
      y: coord.y,
      pages: [
        makePage({
          graphic: { character_name: 'Hero' },
          trigger: 0,
          list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never);

    expect(event.overTrigger()).toBe(false);

    event.through = true;
    expect(event.overTrigger()).toBe(true);

    const invalidEvent = new Game_Event(1, {
      id: 100,
      name: 'invalid',
      x: -1,
      y: -1,
      pages: [makePage({ through: true, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    expect(invalidEvent.overTrigger()).toBe(false);
  });

  it('does not trigger touch events while the map interpreter is running', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'test',
      x: 5,
      y: 5,
      pages: [
        makePage({
          graphic: { character_name: 'Hero' },
          trigger: 1,
          list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }],
        }),
      ],
    } as never);
    $game_system.mapInterpreter = { running: () => true };

    const triggered = event.checkEventTriggerTouch(5, 5);

    expect(triggered).toBe(false);
    expect(event.starting).toBe(false);
  });

  it('auto-starts touch and autorun events when their trigger conditions match', () => {
    const touchEvent = new Game_Event(1, {
      id: 99,
      name: 'touch',
      x: 5,
      y: 5,
      pages: [makePage({ trigger: 2, through: true, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    expect(touchEvent.starting).toBe(true);

    const autorunEvent = new Game_Event(1, {
      id: 100,
      name: 'autorun',
      x: 1,
      y: 1,
      pages: [makePage({ trigger: 3, list: [{ code: 101, parameters: [] }, { code: 0, parameters: [] }] })],
    } as never);

    expect(autorunEvent.starting).toBe(true);
  });

  it('sets up and updates a parallel event interpreter', () => {
    const event = new Game_Event(1, {
      id: 99,
      name: 'parallel',
      x: 1,
      y: 1,
      pages: [makePage({ trigger: 4, list: [{ code: 101, parameters: ['parallel'] }, { code: 0, parameters: [] }] })],
    } as never);
    const interpreter = {
      running: vi.fn(() => false),
      setup: vi.fn(),
      update: vi.fn(),
    };
    (event as unknown as { _interpreter: typeof interpreter })._interpreter = interpreter;

    event.update();

    expect(interpreter.running).toHaveBeenCalled();
    expect(interpreter.setup).toHaveBeenCalledWith(event.list, 99);
    expect(interpreter.update).toHaveBeenCalled();
  });
});
