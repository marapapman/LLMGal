import { Game_System } from '../data/Game_System';
import { Game_Actors } from '../data/Game_Actors';
import { Game_Party } from '../data/Game_Party';
import { Game_Temp } from '../data/Game_Temp';
import { Game_Task } from '../data/Game_Task';
import { Game_Switches } from '../data/Game_Switches';
import { Game_Variables } from '../data/Game_Variables';
import { Game_SelfSwitches } from '../data/Game_SelfSwitches';
import { Game_Screen } from '../data/Game_Screen';
import type { ActorData, Game_Actor } from '../data/Game_Actor';
import type { Game_Map } from '../data/map/Game_Map';
import type { Game_Player } from '../data/map/Game_Player';
import type { Input } from '../rgss/Input';
import systemJson from '../../public/data/System.json';
import actorsJson from '../../public/data/Actors.json';
import coreJson from '../../public/data/GmudCore.json';
import taskJson from '../../public/data/GmudTask.json';
import { RPG_Task } from '../data/rpg/RPG_Task';

export interface EventCommand {
  code: number;
  indent: number;
  parameters: unknown[];
}

export interface CommonEventData {
  id: number;
  name: string;
  trigger: number;
  switchId: number;
  list: EventCommand[];
}

export let $game_system!: Game_System;
export let $game_actors!: Game_Actors;
export let $game_party!: Game_Party;
export let $game_temp!: Game_Temp;
export let $game_task!: Game_Task;
export let $game_switches!: Game_Switches;
export let $game_variables!: Game_Variables;
export let $game_self_switches!: Game_SelfSwitches;
export let $game_map!: Game_Map;
export let $game_player!: Game_Player;
export let $game_actor!: Game_Actor;
export let $input!: Input;
export let $DEBUG = false;
export let $game_screen!: Game_Screen;
export let $data_common_events!: (CommonEventData | null)[];

export function setGameSystem(value: Game_System): void {
  $game_system = value;
}

export function setGameActors(value: Game_Actors): void {
  $game_actors = value;
}

export function setGameParty(value: Game_Party): void {
  $game_party = value;
}

export function setGameTemp(value: Game_Temp): void {
  $game_temp = value;
  (globalThis as Record<string, unknown>).__game_temp = value;
}

export function setGameTask(value: Game_Task): void {
  $game_task = value;
  (globalThis as Record<string, unknown>).__game_task = value;
}

export function setGameSwitches(value: Game_Switches): void {
  $game_switches = value;
}

export function setGameVariables(value: Game_Variables): void {
  $game_variables = value;
}

export function setGameSelfSwitches(value: Game_SelfSwitches): void {
  $game_self_switches = value;
}

export function setGameScreen(value: Game_Screen): void {
  $game_screen = value;
}

export function setGameMap(value: Game_Map): void {
  $game_map = value;
  (globalThis as Record<string, unknown>).__game_map = value;
}

export function setGamePlayer(value: Game_Player): void {
  $game_player = value;
  (globalThis as Record<string, unknown>).__game_player = value;
}

export function setGameActor(value: Game_Actor): void {
  $game_actor = value;
  (globalThis as Record<string, unknown>).__game_actor = value;
}

export function setInput(value: Input): void {
  $input = value;
  (globalThis as Record<string, unknown>).__input = value;
}

export function setDebug(value: boolean): void {
  $DEBUG = value;
}

export function setDataCommonEvents(value: (CommonEventData | null)[]): void {
  $data_common_events = value;
}

export function initGlobals(
  systemData: unknown = systemJson,
  actorsData: unknown = actorsJson,
  coreData: unknown = coreJson,
): void {
  const system = new Game_System();
  const systemRecord = systemData as Record<string, unknown>;
  system.magicNumber = (systemRecord.magic_number as number | undefined) ?? system.magicNumber;

  $game_system = system;
  $game_actors = new Game_Actors(actorsData as (ActorData | null)[], coreData);
  $game_party = new Game_Party($game_actors);
  $game_temp = new Game_Temp();
  $game_switches = new Game_Switches();
  $game_variables = new Game_Variables();
  $game_self_switches = new Game_SelfSwitches();
  $game_screen = new Game_Screen();
  $game_actor = $game_actors.get(1) ?? $game_actor;
  $game_task = new Game_Task(
    $game_actor,
    $game_party,
    new RPG_Task(taskJson as Record<string, unknown>),
  );
  $data_common_events = [];
  syncToGlobalThis();
}

function syncToGlobalThis(): void {
  (globalThis as Record<string, unknown>).__game_system = $game_system;
  (globalThis as Record<string, unknown>).__game_switches = $game_switches;
  (globalThis as Record<string, unknown>).__game_variables = $game_variables;
  (globalThis as Record<string, unknown>).__game_self_switches = $game_self_switches;
  (globalThis as Record<string, unknown>).__game_party = $game_party;
  (globalThis as Record<string, unknown>).__game_actors = $game_actors;
  (globalThis as Record<string, unknown>).__game_actor = $game_actor;
  (globalThis as Record<string, unknown>).__game_temp = $game_temp;
  (globalThis as Record<string, unknown>).__game_task = $game_task;
}

/**
 * 延迟初始化 $game_map / $game_player，避免与 data/map 模块的循环依赖。
 * 在进入 Scene_Map 前调用。
 */
export async function ensureMapGlobals(): Promise<void> {
  if (!$game_map) {
    const { Game_Map } = await import('../data/map/Game_Map');
    const { Game_Player } = await import('../data/map/Game_Player');
    $game_map = new Game_Map();
    $game_player = new Game_Player();
    (globalThis as Record<string, unknown>).__game_map = $game_map;
    (globalThis as Record<string, unknown>).__game_player = $game_player;
  }
}
