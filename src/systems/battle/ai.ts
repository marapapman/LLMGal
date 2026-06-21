import type { Game_Battler } from '../../data/battle/Game_Battler';

export type AIActionType = 'attack' | 'guard' | 'escape' | 'skill';

export interface AIChoice {
  action: AIActionType;
  target: Game_Battler;
}

export function selectAction(
  actor: Game_Battler,
  enemies: readonly Game_Battler[],
): AIChoice {
  if (enemies.length === 0) {
    throw new Error('no available targets');
  }

  const hpRatio = actor.hp / actor.maxhp;
  const roll = Math.random();

  let chosenAction: AIActionType;
  if (hpRatio < 0.1 && roll < 0.2) {
    chosenAction = 'escape';
  } else if (hpRatio < 0.3 && roll < 0.2) {
    chosenAction = 'guard';
  } else {
    chosenAction = 'attack';
  }

  const target = pickLowestHpTarget(enemies);
  return { action: chosenAction, target };
}

function pickLowestHpTarget(enemies: readonly Game_Battler[]): Game_Battler {
  return enemies.reduce((lowest, current) =>
    current.hp < lowest.hp ? current : lowest,
  );
}
