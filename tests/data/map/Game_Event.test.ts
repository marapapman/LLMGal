import { describe, expect, it, beforeEach } from 'vitest';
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

function makePage(overrides: {
  condition?: Record<string, unknown>;
  trigger?: number;
  list?: { code: number; parameters: unknown[] }[];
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
    through: false,
    always_on_top: false,
    trigger: overrides.trigger ?? 0,
    list: overrides.list ?? [{ code: 0, parameters: [] }],
  };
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
});
