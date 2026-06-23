import type { Game_Troop } from '../../data/battle/Game_Troop';
import type { Game_Party } from '../../data/Game_Party';
import type { Game_Task, RewardResult } from '../../data/Game_Task';
import type { Game_Temp } from '../../data/Game_Temp';
import type { RPG_Enemy } from '../../data/rpg/RPG_Enemy';

export interface DropItem {
  type: 'item' | 'weapon' | 'armor';
  id: number;
}

export interface BattleReward {
  exp: number;
  gold: number;
  drops: DropItem[];
}

export interface BattleResult {
  reward: BattleReward;
  leveledUp: number[];
  wantedReward: RewardResult | null;
  tanRewardText: string | null;
  newHomeWon: boolean;
}

export function calcExp(troop: Game_Troop): number {
  return troop.expTotal;
}

export function calcGold(troop: Game_Troop): number {
  return troop.goldTotal;
}

export function calcDrops(
  enemies: readonly RPG_Enemy[],
  dropRate = 0.3,
): DropItem[] {
  const drops: DropItem[] = [];
  for (const enemy of enemies) {
    if (Math.random() < dropRate) {
      drops.push({ type: 'item', id: Math.max(1, enemy.id) });
    }
  }
  return drops;
}

export function applyResult(
  troop: Game_Troop,
  party: Game_Party,
  task?: Game_Task,
  temp?: Game_Temp,
): BattleResult {
  const reward: BattleReward = {
    exp: calcExp(troop),
    gold: calcGold(troop),
    drops: [],
  };

  party.gainGold(reward.gold);

  const leveledUp: number[] = [];
  for (const actor of party.actors) {
    const beforeLevel = actor.level;
    actor.gainExp(reward.exp);
    if (actor.level > beforeLevel) {
      leveledUp.push(actor.id);
    }
  }

  applyTaskKillResult(troop, party, task);
  const wantedReward = applyWantedResult(troop, party, task, temp);
  const tanRewardText = applyTanResult(troop, party, task);
  const newHomeWon = applyNewHomeResult(troop, party);

  return { reward, leveledUp, wantedReward, tanRewardText, newHomeWon };
}

export function applyTaskKillResult(
  troop: Game_Troop,
  party: Game_Party,
  task?: Game_Task,
): number | null {
  if (!task || task.killId <= 0) {
    return null;
  }
  const actor = party.actors[0];
  if (!actor) {
    return null;
  }
  const target = troop.enemies.find(
    (enemy) => enemy.id === task.killId && enemy.dead,
  );
  if (!target) {
    return null;
  }
  actor.recordNpcKill(target.id);
  actor.taskKill += 1;
  task.markNpcKilled(target.id);
  task.killId = -1;
  task.completeTask(3);
  return target.id;
}

export function applyWantedResult(
  troop: Game_Troop,
  party: Game_Party,
  task?: Game_Task,
  temp?: Game_Temp,
): RewardResult | null {
  if (!task || task.wantedPlace <= 0) {
    return null;
  }
  const target = troop.enemies.find((enemy) => enemy.id === 198 && enemy.dead);
  if (!target) {
    return null;
  }
  const actor = party.actors[0];
  if (!actor) {
    return null;
  }
  const reward = task.giveWantedReward();
  actor.badmanKill += 1;
  task.clearWanted(temp);
  return reward;
}

export function applyTanResult(
  troop: Game_Troop,
  party: Game_Party,
  task?: Game_Task,
): string | null {
  if (!task) {
    return null;
  }
  const actor = party.actors[0];
  if (!actor || actor.tanId <= 0) {
    return null;
  }
  const target = troop.enemies.find(
    (enemy) => enemy.id > 162 && enemy.id < 171 && enemy.dead,
  );
  if (!target) {
    return null;
  }
  actor.recordNpcKill(target.id);
  task.markNpcKilled(target.id);
  party.loseItem(20 + actor.tanId, 1);
  return task.giveTanReward();
}

export function applyNewHomeResult(
  troop: Game_Troop,
  party: Game_Party,
): boolean {
  const actor = party.actors[0];
  if (!actor) {
    return false;
  }
  const target = troop.enemies.find((enemy) => enemy.id === 162 && enemy.dead);
  if (!target) {
    return false;
  }
  actor.haveNewHome = true;
  actor.roomLevel = 1;
  return true;
}
