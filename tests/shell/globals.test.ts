import { describe, it, expect, beforeEach } from 'vitest';
import {
  $game_system,
  $game_actors,
  $game_party,
  $game_temp,
  $game_task,
  $game_actor,
  setGameSystem,
  setGameActors,
  setGameParty,
  setGameTemp,
  setGameTask,
  setGameActor,
  initGlobals,
} from '../../src/shell/globals';
import { Game_System } from '../../src/data/Game_System';
import { Game_Actors } from '../../src/data/Game_Actors';
import { Game_Party } from '../../src/data/Game_Party';
import { Game_Temp } from '../../src/data/Game_Temp';
import { Game_Task } from '../../src/data/Game_Task';
import { RPG_Task } from '../../src/data/rpg/RPG_Task';

function resetGlobals(): void {
  setGameSystem(new Game_System());
  setGameActors(new Game_Actors([null]));
  setGameParty(new Game_Party());
  setGameTemp(new Game_Temp());
  const actor = new Game_Actors(mockActors).get(1);
  if (actor) {
    setGameActor(actor);
    setGameTask(new Game_Task(actor, new Game_Party(), new RPG_Task()));
  }
}

const mockSystem = { magic_number: 12345 };
const mockActors = [
  null,
  {
    id: 1,
    name: 'Test',
    character_name: 'TestChar',
    class_id: 1,
    initial_level: 1,
    final_level: 2,
    exp_basis: 30,
    exp_inflation: 30,
    parameters: [[0, 0, 0, 0, 0, 0]],
  },
];
const mockCore = { version: 1 };

describe('globals', () => {
  beforeEach(() => {
    resetGlobals();
  });

  it('exports mutable singleton variables', () => {
    expect($game_system).toBeInstanceOf(Game_System);
    expect($game_actors).toBeInstanceOf(Game_Actors);
    expect($game_party).toBeInstanceOf(Game_Party);
    expect($game_temp).toBeInstanceOf(Game_Temp);
    expect($game_task).toBeInstanceOf(Game_Task);
  });

  it('setters reassign the singleton variables', () => {
    const nextSystem = new Game_System();
    const nextActors = new Game_Actors([null]);
    const nextParty = new Game_Party();
    const nextTemp = new Game_Temp();
    const actor = new Game_Actors(mockActors).get(1);
    if (!actor) throw new Error('actor 1 not found');
    const nextTask = new Game_Task(actor, nextParty, new RPG_Task());

    setGameSystem(nextSystem);
    setGameActors(nextActors);
    setGameParty(nextParty);
    setGameTemp(nextTemp);
    setGameActor(actor);
    setGameTask(nextTask);

    expect($game_system).toBe(nextSystem);
    expect($game_actors).toBe(nextActors);
    expect($game_party).toBe(nextParty);
    expect($game_temp).toBe(nextTemp);
    expect($game_actor).toBe(actor);
    expect($game_task).toBe(nextTask);
    expect((globalThis as Record<string, unknown>).__game_temp).toBe(nextTemp);
    expect((globalThis as Record<string, unknown>).__game_actor).toBe(actor);
    expect((globalThis as Record<string, unknown>).__game_task).toBe(nextTask);
  });

  it('initGlobals initializes all singletons from provided data', () => {
    initGlobals(mockSystem, mockActors, mockCore);

    expect($game_system).toBeInstanceOf(Game_System);
    expect($game_system.magicNumber).toBe(12345);
    expect($game_actors).toBeInstanceOf(Game_Actors);
    expect($game_party).toBeInstanceOf(Game_Party);
    expect($game_actors.get(1)?.name).toBe('Test');
    expect($game_temp).toBeInstanceOf(Game_Temp);
    expect($game_task).toBeInstanceOf(Game_Task);
    expect((globalThis as Record<string, unknown>).__game_temp).toBe($game_temp);
    expect((globalThis as Record<string, unknown>).__game_actor).toBe($game_actor);
    expect((globalThis as Record<string, unknown>).__game_task).toBe($game_task);
  });

  it('initGlobals falls back to defaults when system data lacks magic_number', () => {
    initGlobals({}, mockActors, mockCore);

    expect($game_system).toBeInstanceOf(Game_System);
    expect($game_system.magicNumber).toBe(0);
  });

  it('initGlobals loads the bundled data files by default', () => {
    initGlobals();

    expect($game_system).toBeInstanceOf(Game_System);
    expect($game_actors).toBeInstanceOf(Game_Actors);
    expect($game_party).toBeInstanceOf(Game_Party);
    expect($game_temp).toBeInstanceOf(Game_Temp);
    expect($game_task).toBeInstanceOf(Game_Task);
  });
});
