import type { Game_Troop } from '../../data/battle/Game_Troop';
import type { Game_Party } from '../../data/Game_Party';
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

export function applyResult(troop: Game_Troop, party: Game_Party): BattleResult {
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

  return { reward, leveledUp };
}
