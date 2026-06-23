import { describe, it, expect, beforeEach } from 'vitest';
import { Scene_Map } from '../../src/scenes/Scene_Map';
import { Scene_Event } from '../../src/scenes/Scene_Event';
import { Scene_Study } from '../../src/scenes/Scene_Study';
import { Scene_Battle } from '../../src/scenes/battle/Scene_Battle';
import { Scene_Shop } from '../../src/scenes/shop/Scene_Shop';
import { Game_Map, type MapEventData } from '../../src/data/map/Game_Map';
import { Game_Player } from '../../src/data/map/Game_Player';
import { Game_Event } from '../../src/data/map/Game_Event';
import { Game_System } from '../../src/data/Game_System';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Switches } from '../../src/data/Game_Switches';
import { Game_Variables } from '../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../src/data/Game_SelfSwitches';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Party } from '../../src/data/Game_Party';
import { Input } from '../../src/rgss/Input';
import { Graphics } from '../../src/rgss/Graphics';
import { Spriteset_Map } from '../../src/systems/Spriteset_Map';
import actorsJson from '../../public/data/Actors.json';
import gmudSystemJson from '../../public/data/GmudSystem.json';
import {
  $game_map,
  $game_player,
  $game_system,
  $game_temp,
  $game_actor,
  $game_switches,
  $game_variables,
  $input,
  setGameMap,
  setGamePlayer,
  setGameSystem,
  setGameTemp,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameActors,
  setGameParty,
  setGameActor,
  setInput,
} from '../../src/shell/globals';

const exportedBattleBgm = gmudSystemJson.battle_bgm as { name: string };
const exportedBattleStartSe = gmudSystemJson.battle_start_se as { name: string };

interface FakeMessageEvent {
  data?: unknown;
}

class FakeCoupleWebSocket {
  static instances: FakeCoupleWebSocket[] = [];

  readonly url: string;
  readyState = 0;
  readonly sent: string[] = [];
  private readonly listeners: Record<string, ((event: FakeMessageEvent) => void)[]> = {};

  constructor(url: string) {
    this.url = url;
    FakeCoupleWebSocket.instances.push(this);
  }

  addEventListener(type: 'open', listener: () => void): void;
  addEventListener(type: 'message', listener: (event: FakeMessageEvent) => void): void;
  addEventListener(
    type: 'open' | 'message',
    listener: (() => void) | ((event: FakeMessageEvent) => void),
  ): void {
    const listeners = this.listeners[type] ?? [];
    listeners.push(listener as (event: FakeMessageEvent) => void);
    this.listeners[type] = listeners;
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3;
  }

  open(): void {
    this.readyState = 1;
    this.dispatch('open', {});
  }

  emitMessage(data: string): void {
    this.dispatch('message', { data });
  }

  private dispatch(type: string, event: FakeMessageEvent): void {
    for (const listener of this.listeners[type] ?? []) {
      listener(event);
    }
  }
}

function resetGlobals(): void {
  delete (globalThis as Record<string, unknown>).__llmgalCoupleNetwork;
  FakeCoupleWebSocket.instances = [];
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  setInput(new Input());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameParty(new Game_Party(actors));
  setGameActor(actors.get(1)!);
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
}

function term(): { code: 0; indent: 0; parameters: [] } {
  return { code: 0, indent: 0, parameters: [] };
}

function hasEventAt(x: number, y: number): boolean {
  for (const event of $game_map.events.values()) {
    if (event.x === x && event.y === y) {
      return true;
    }
  }
  return false;
}

function tap(registry: { tick(): void }, code = 'Enter'): void {
  $input.injectKeyDown(code);
  registry.tick();
  $input.injectKeyUp(code);
  registry.tick();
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

function makeEventData(
  id: number,
  x: number,
  y: number,
  trigger: number,
  list: MapEventData['pages'][number]['list'],
): MapEventData {
  return {
    id,
    name: `Event${id}`,
    x,
    y,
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
          list: [],
          repeat: false,
          skippable: false,
        },
        walk_anime: true,
        step_anime: false,
        direction_fix: false,
        through: false,
        always_on_top: false,
        trigger,
        list,
      },
    ],
  };
}

describe('Scene_Map', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('start sets up the map, moves the player, creates a spriteset and interpreter', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();

    expect($game_map.mapId).toBe(1);
    expect($game_player.x).toBe(0);
    expect($game_player.y).toBe(0);
    expect(scene.spriteset).toBeInstanceOf(Spriteset_Map);
    expect($game_system.mapInterpreter).not.toBeNull();
  });

  it('moves the player down when Input.dir4 is 2 and the tile is passable', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);

    $input.injectKeyDown('ArrowDown');
    scene.update();

    expect($game_player.y).toBe(coord.y + 1);
    expect($game_player.direction).toBe(2);
  });

  it('does not move the player down when the tile is not passable', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();
    const coord = findBlockedDown($game_map);
    $game_player.moveto(coord.x, coord.y);

    $input.injectKeyDown('ArrowDown');
    scene.update();

    expect($game_player.y).toBe(coord.y);
  });

  it('triggers a key-press event when C is pressed', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);

    const data = makeEventData(99, coord.x, coord.y, 0, [
      { code: 122, indent: 0, parameters: [1, 1, 0, 0, 77] },
      term(),
    ]);
    $game_map.events.set(99, new Game_Event($game_map.mapId, data));

    $input.injectKeyDown('Enter');
    scene.update();

    expect($game_variables.get(1)).toBe(77);
  });

  it('starts an auto event with trigger 2 when the player is on the same tile', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();
    const coord = findPassableDown($game_map);
    $game_player.moveto(coord.x, coord.y);

    const data = makeEventData(98, coord.x, coord.y, 2, [
      { code: 121, indent: 0, parameters: [5, 5, 0] },
      term(),
    ]);
    $game_map.events.set(98, new Game_Event($game_map.mapId, data));

    scene.update();

    expect($game_switches.isOn(5)).toBe(true);
  });

  it('performs a transfer and rebuilds the spriteset when requested', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();
    const oldSpriteset = scene.spriteset;
    const oldInterpreter = $game_system.mapInterpreter;

    $game_temp.playerTransferring = true;
    $game_temp.playerNewMapId = 2;
    $game_temp.playerNewX = 4;
    $game_temp.playerNewY = 5;
    $game_temp.playerNewDirection = 8;

    scene.update();

    expect($game_map.mapId).toBe(2);
    expect($game_player.x).toBe(4);
    expect($game_player.y).toBe(5);
    expect($game_player.direction).toBe(8);
    expect($game_temp.playerTransferring).toBe(false);
    expect(scene.spriteset).not.toBe(oldSpriteset);
    expect($game_system.mapInterpreter).not.toBe(oldInterpreter);
  });

  it('sets menu calling flag when B is pressed', () => {
    const scene = new Scene_Map(new Graphics(), 1);
    scene.start();

    $input.injectKeyDown('Escape');
    scene.update();

    expect($game_temp.menuCalling).toBe(true);
    expect($game_temp.menuBeep).toBe(true);
  });

  it('switches to Scene_Battle with the exported battle audio when battleCalling is true', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();
    const mapBgm = { name: 'MapTheme', volume: 90, pitch: 100 };
    $game_system.bgmPlay(mapBgm);

    $game_temp.battleCalling = true;
    $game_temp.battleTroopId = 3;
    registry.tick();

    expect(registry.$scene).toBeInstanceOf(Scene_Battle);
    expect($game_temp.battleCalling).toBe(false);
    expect(($game_temp.mapBgm as { name?: string } | null)?.name).toBe(mapBgm.name);
    expect($game_system.playingBgm?.name).toBe(exportedBattleBgm.name);
    if (exportedBattleStartSe.name.length > 0) {
      expect($game_system.lastSe?.name).toBe(exportedBattleStartSe.name);
    } else {
      expect($game_system.lastSe).toBeNull();
    }
    expect($game_temp.inBattle).toBe(true);
  });

  it('opens the Ping Yizhi tile event from the real map with the confirm key', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 18, 9, 7, undefined, registry);
    registry.$scene = scene;
    registry.tick();
    $game_player.direction = 8;

    $input.injectKeyDown('Enter');
    registry.tick();
    $input.injectKeyUp('Enter');
    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Event) {
        break;
      }
    }

    expect(registry.$scene).toBeInstanceOf(Scene_Event);
    const eventScene = registry.$scene as Scene_Event;
    expect(eventScene.npcId).toBe(26);
  });

  it('switches to Scene_Shop when shopCalling is true', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_temp.shopCalling = true;
    $game_temp.shopGoods = [[1, 1]];
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Shop) {
        break;
      }
    }

    expect($game_temp.shopCalling).toBe(false);
    expect(registry.$scene).toBeInstanceOf(Scene_Shop);
  });

  it('switches to Scene_Study when studyCalling is true', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_temp.studyCalling = true;
    $game_temp.studyId = 1;
    $game_temp.studyType = 0;
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Study) {
        break;
      }
    }

    expect($game_temp.studyCalling).toBe(false);
    expect(registry.$scene).toBeInstanceOf(Scene_Study);
    const study = registry.$scene as Scene_Study;
    expect(study.skillWindow.item_max).toBeGreaterThan(0);
    expect(study.selectedStudyEntry).toEqual({ kungfuId: 10, maxLevel: 40 });
  });

  it('switches to Scene_Study with book skill list when studyType is item', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_temp.studyCalling = true;
    $game_temp.studyId = 11;
    $game_temp.studyType = 1;
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Study) {
        break;
      }
    }

    expect($game_temp.studyCalling).toBe(false);
    expect(registry.$scene).toBeInstanceOf(Scene_Study);
    const study = registry.$scene as Scene_Study;
    expect(study.selectedStudyEntry).toEqual({ kungfuId: 2, maxLevel: 250 });
  });

  it('switches to Scene_Study with couple skill list when studyType is couple', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_actor.setCoupleKungfuList([[12, 80], [43, 120]]);
    $game_temp.studyCalling = true;
    $game_temp.studyId = 0;
    $game_temp.studyType = 2;
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Study) {
        break;
      }
    }

    expect($game_temp.studyCalling).toBe(false);
    expect(registry.$scene).toBeInstanceOf(Scene_Study);
    const study = registry.$scene as Scene_Study;
    expect(study.selectedStudyEntry).toEqual({ kungfuId: 12, maxLevel: 80 });
  });

  it('switches to Scene_Event when eventCalling is true', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_temp.eventCalling = true;
    $game_temp.eventType = 0;
    $game_temp.eventId = 198;
    $game_temp.eventNumber = 1;
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Event) {
        break;
      }
    }

    expect($game_temp.eventCalling).toBe(false);
    expect(registry.$scene).toBeInstanceOf(Scene_Event);
    const eventScene = registry.$scene as Scene_Event;
    expect(eventScene.eventType).toBe(0);
    expect(eventScene.npcId).toBe(198);
    expect(eventScene.eventNumber).toBe(1);
  });

  it('wires configured WebSocket transport into the couple event scene', async () => {
    const globalState = globalThis as Record<string, unknown>;
    globalState.__llmgalCoupleNetwork = {
      url: 'ws://127.0.0.1:8787/couple',
      channel: 'room-a',
      WebSocketCtor: FakeCoupleWebSocket,
    };
    $game_actor.learnKungfu(12, 80);

    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const scene = new Scene_Map(registry.graphics, 1, 0, 0, undefined, registry);
    registry.$scene = scene;
    registry.tick();

    $game_temp.eventCalling = true;
    $game_temp.eventType = 0;
    $game_temp.eventId = 100000;
    $game_temp.eventNumber = 1;
    registry.tick();

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Event) {
        break;
      }
    }

    expect(registry.$scene).toBeInstanceOf(Scene_Event);
    const socket = FakeCoupleWebSocket.instances[0];
    expect(socket.url).toBe('ws://127.0.0.1:8787/couple');
    socket.open();

    const eventScene = registry.$scene as Scene_Event;
    eventScene.npcMenu.index = 1;
    tap(registry);

    socket.emitMessage(JSON.stringify({
      type: 'llmgal-couple',
      channel: 'room-a',
      message: 'kf_list',
    }));
    registry.tick();

    expect(socket.sent.map((message) => JSON.parse(message))).toEqual([
      {
        type: 'llmgal-couple',
        channel: 'room-a',
        message: 'kf_list|12080',
      },
    ]);
  });

  it('opens Scene_Event from the injected wanted badman map event', async () => {
    const registry = new (await import('../../src/scenes/scene-registry')).SceneRegistry(new Graphics(), $input);
    const wantedEvent = makeEventData(0, 2, 3, 0, [
      { code: 355, indent: 0, parameters: ['$scene=Scene_Event.new(0,198)'] },
      term(),
    ]);
    wantedEvent.name = '赵梅';
    wantedEvent.pages[0].graphic.character_name = 'Bad_Woman';
    $game_temp.badmanPlace = 3;
    $game_temp.badMan = wantedEvent;
    const scene = new Scene_Map(registry.graphics, 3, 2, 4, undefined, registry);
    registry.$scene = scene;
    registry.tick();
    $game_player.direction = 8;

    $input.injectKeyDown('Enter');
    registry.tick();
    $input.injectKeyUp('Enter');

    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      registry.tick();
      if (registry.$scene instanceof Scene_Event) {
        break;
      }
    }

    expect(registry.$scene).toBeInstanceOf(Scene_Event);
    const eventScene = registry.$scene as Scene_Event;
    expect(eventScene.eventType).toBe(0);
    expect(eventScene.npcId).toBe(198);
  });
});
