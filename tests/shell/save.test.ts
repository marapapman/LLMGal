import { describe, it, expect, beforeEach } from 'vitest';
import { clearAllSaves, hasSave, saveGame, loadGame, deleteSave } from '../../src/shell/save';
import { Game_Switches } from '../../src/data/Game_Switches';
import { Game_Variables } from '../../src/data/Game_Variables';
import { Game_SelfSwitches } from '../../src/data/Game_SelfSwitches';
import { Game_System } from '../../src/data/Game_System';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Task } from '../../src/data/Game_Task';
import { Game_Map } from '../../src/data/map/Game_Map';
import { Game_Player } from '../../src/data/map/Game_Player';
import { RPG_Task, type RPG_TaskData } from '../../src/data/rpg/RPG_Task';
import actorsJson from '../../public/data/Actors.json';
import taskJson from '../../public/data/GmudTask.json';
import {
  $game_actors,
  $game_map,
  $game_party,
  $game_player,
  $game_self_switches,
  $game_switches,
  $game_task,
  $game_temp,
  $game_variables,
  $game_system,
  setGameSystem,
  setGameActors,
  setGameParty,
  setGameTask,
  setGameTemp,
  setGameSwitches,
  setGameVariables,
  setGameSelfSwitches,
  setGameMap,
  setGamePlayer,
  setGameActor,
} from '../../src/shell/globals';

function resetGlobals(): void {
  setGameSwitches(new Game_Switches());
  setGameVariables(new Game_Variables());
  setGameSelfSwitches(new Game_SelfSwitches());
  setGameSystem(new Game_System());
  setGameTemp(new Game_Temp());
  const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
  setGameActors(actors);
  setGameActor(actors.get(1)!);
  setGameParty(new Game_Party(actors));
  setGameTask(new Game_Task(actors.get(1)!, $game_party, new RPG_Task(taskJson as RPG_TaskData)));
  setGamePlayer(new Game_Player());
  const map = new Game_Map();
  setGameMap(map);
  // 同步到 globalThis
  (globalThis as Record<string, unknown>).__game_system = $game_system;
  (globalThis as Record<string, unknown>).__game_switches = $game_switches;
  (globalThis as Record<string, unknown>).__game_variables = $game_variables;
  (globalThis as Record<string, unknown>).__game_self_switches = $game_self_switches;
  (globalThis as Record<string, unknown>).__game_party = $game_party;
  (globalThis as Record<string, unknown>).__game_actors = $game_actors;
  (globalThis as Record<string, unknown>).__game_temp = $game_temp;
  (globalThis as Record<string, unknown>).__game_task = $game_task;
  (globalThis as Record<string, unknown>).__game_map = $game_map;
  (globalThis as Record<string, unknown>).__game_player = $game_player;
}

describe('save system', () => {
  beforeEach(() => {
    clearAllSaves();
    resetGlobals();
  });

  it('saves and restores game state to a slot', () => {
    $game_party.gainGold(500);
    $game_party.gainItem(1, 3);
    $game_switches.set(10, true);
    $game_variables.set(5, 42);
    $game_self_switches.set('1_2_A', true);
    $game_task.freeWork = 2;
    $game_task.findId = 6;
    $game_task.setBadman($game_temp);
    $game_actors.get(1)?.gainPot(12);
    $game_actors.get(1)?.learnKungfu(11, 3, 4);
    $game_map.setup(1);
    $game_player.moveto(7, 8);
    $game_player.direction = 6;

    expect(saveGame(1)).toBe(true);
    expect(hasSave(1)).toBe(true);

    resetGlobals();
    expect($game_party.gold).not.toBe(500);

    expect(loadGame(1)).toBe(true);
    expect($game_party.gold).toBe(500);
    expect($game_switches.isOn(10)).toBe(true);
    expect($game_variables.get(5)).toBe(42);
    expect($game_self_switches.get('1_2_A')).toBe(true);
    expect($game_task.freeWork).toBe(2);
    expect($game_task.findId).toBe(6);
    expect($game_task.wantedPlace).toBeGreaterThan(0);
    expect($game_temp.badmanPlace).toBe($game_task.wantedPlace);
    expect($game_temp.badMan?.name).toBe($game_task.wantedName);
    expect($game_actors.get(1)?.pot).toBe(12);
    expect($game_actors.get(1)?.getKungfuLevel(11)).toBe(3);
    expect((globalThis as { __game_actor?: { pot?: number } }).__game_actor?.pot).toBe(12);
  });

  it('returns false when loading an empty slot', () => {
    expect(hasSave(2)).toBe(false);
    expect(loadGame(2)).toBe(false);
  });

  it('deletes a saved slot', () => {
    saveGame(3);
    expect(hasSave(3)).toBe(true);
    deleteSave(3);
    expect(hasSave(3)).toBe(false);
  });

  it('uses distinct keys for different slots', () => {
    $game_party.gainGold(100);
    saveGame(1);
    resetGlobals();
    $game_party.gainGold(200);
    saveGame(2);
    resetGlobals();
    loadGame(1);
    expect($game_party.gold).toBe(100);
    resetGlobals();
    loadGame(2);
    expect($game_party.gold).toBe(200);
  });
});
