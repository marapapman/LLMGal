import { Game_System } from '../data/Game_System';
import { Game_Actors } from '../data/Game_Actors';
import { Game_Party } from '../data/Game_Party';
import { Game_Temp } from '../data/Game_Temp';
import type { ActorData } from '../data/Game_Actor';
import systemJson from '../../public/data/System.json';
import actorsJson from '../../public/data/Actors.json';
import coreJson from '../../public/data/GmudCore.json';

export let $game_system!: Game_System;
export let $game_actors!: Game_Actors;
export let $game_party!: Game_Party;
export let $game_temp!: Game_Temp;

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
}
