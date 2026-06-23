import { describe, expect, it } from 'vitest';
import { Game_Troop } from '../../../src/data/battle/Game_Troop';
import { Game_Enemy } from '../../../src/data/battle/Game_Enemy';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Actors } from '../../../src/data/Game_Actors';
import { Game_Task } from '../../../src/data/Game_Task';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { RPG_Task, type RPG_TaskData } from '../../../src/data/rpg/RPG_Task';
import { RPG_Enemy } from '../../../src/data/rpg/RPG_Enemy';
import {
  calcExp,
  calcGold,
  applyResult,
  applyNewHomeResult,
  applyTaskKillResult,
  applyTanResult,
  applyWantedResult,
} from '../../../src/systems/battle/result';
import actorsJson from '../../../public/data/Actors.json';
import coreJson from '../../../public/data/GmudCore.json';
import taskJson from '../../../public/data/GmudTask.json';

describe('battle result', () => {
  it('sums exp and gold from a troop', () => {
    const enemy = new Game_Enemy(
      new RPG_Enemy({ hp: 1, maxhp: 1, exp: 100, gold: 50 }),
    );
    const troop = new Game_Troop();
    (troop as unknown as { enemies: Game_Enemy[] }).enemies = [enemy];

    expect(calcExp(troop)).toBe(100);
    expect(calcGold(troop)).toBe(50);
  });

  it('applies result to party', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);

    const enemy = new Game_Enemy(
      new RPG_Enemy({ hp: 1, maxhp: 1, exp: 5000, gold: 100 }),
    );
    const troop = new Game_Troop();
    (troop as unknown as { enemies: Game_Enemy[] }).enemies = [enemy];

    const beforeGold = party.gold;
    const result = applyResult(troop, party);

    expect(party.gold).toBe(beforeGold + 100);
    expect(result.reward.exp).toBe(5000);
    expect(result.wantedReward).toBeNull();
  });

  it('marks Ping Yizhi kill tasks as complete when the target is defeated', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);
    const actor = party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const task = new Game_Task(actor, party, new RPG_Task(taskJson as RPG_TaskData));
    task.killId = 12;
    task.killReward = 321;

    const enemy = new Game_Enemy(
      new RPG_Enemy({ id: 12, hp: 1, maxhp: 1, exp: 10, gold: 0 }),
    );
    enemy.hp = 0;
    const troop = new Game_Troop();
    troop.enemies = [enemy];

    const completedId = applyTaskKillResult(troop, party, task);

    expect(completedId).toBe(12);
    expect(task.killId).toBe(-1);
    expect(task.guReward).toBe(321);
    expect(task.finishFlag).toBe(true);
    expect(task.killedNpcIds).toEqual([12]);
    expect(actor.taskKill).toBe(1);
    expect(actor.killList).toEqual([12]);
  });

  it('clears wanted badman state when the badman is defeated', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);
    const actor = party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const task = new Game_Task(actor, party, new RPG_Task(taskJson as RPG_TaskData));
    const temp = new Game_Temp();
    task.wantedPlace = 3;
    task.wantedReward = 80;
    temp.badmanPlace = 3;
    temp.badMan = { id: 0, name: '赵梅', x: 2, y: 3, pages: [] };

    const enemy = new Game_Enemy(
      new RPG_Enemy({ id: 198, hp: 1, maxhp: 1, exp: 0, gold: 0 }),
    );
    enemy.hp = 0;
    const troop = new Game_Troop();
    troop.enemies = [enemy];

    const reward = applyWantedResult(troop, party, task, temp);

    expect(reward).toEqual({
      exp: 80,
      pot: 20,
      money: 0,
      showExp: true,
      showPot: true,
      showMoney: false,
    });
    expect(actor.badmanKill).toBe(1);
    expect(actor.exp).toBe(80);
    expect(actor.pot).toBe(20);
    expect(task.wantedPlace).toBe(0);
    expect(temp.badmanPlace).toBe(0);
    expect(temp.badMan).toBeNull();
  });

  it('applies tan boss rewards when a tan leader is defeated', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);
    const actor = party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    actor.tanId = 1;
    party.gainItem(21, 1);
    const task = new Game_Task(actor, party, new RPG_Task(taskJson as RPG_TaskData));
    const enemy = new Game_Enemy(
      new RPG_Enemy({ id: 163, hp: 1, maxhp: 1, exp: 0, gold: 0 }),
    );
    enemy.hp = 0;
    const troop = new Game_Troop();
    troop.enemies = [enemy];

    const text = applyTanResult(troop, party, task);

    expect(text).toBe('你得到了50000经验值。');
    expect(actor.exp).toBe(50000);
    expect(actor.tanId).toBe(2);
    expect(actor.killList).toEqual([163]);
    expect(task.killedNpcIds).toEqual([163]);
    expect(party.itemNumber(21)).toBe(0);
  });

  it('marks Peach Blossom Valley as owned when the mountain king is defeated', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);
    const actor = party.actors[0];
    if (!actor) throw new Error('actor 1 not found');
    const enemy = new Game_Enemy(
      new RPG_Enemy({ id: 162, hp: 1, maxhp: 1, exp: 0, gold: 0 }),
    );
    enemy.hp = 0;
    const troop = new Game_Troop();
    troop.enemies = [enemy];

    const won = applyNewHomeResult(troop, party);

    expect(won).toBe(true);
    expect(actor.haveNewHome).toBe(true);
    expect(actor.roomLevel).toBe(1);
  });
});
