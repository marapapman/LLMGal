export interface DamageAttacker {
  atk: number;
  intF: number;
}

export interface DamageDefender {
  pdef: number;
  mdef: number;
}

export interface DamageResult {
  damage: number;
  hit: boolean;
  critical: boolean;
}

export type DamageActionType = 'physical' | 'magical';

export function calculateDamage(
  attacker: DamageAttacker,
  defender: DamageDefender,
  actionType: DamageActionType,
): DamageResult {
  const base =
    actionType === 'physical'
      ? attacker.atk * 2 - defender.pdef
      : attacker.intF - defender.mdef;

  const variance = Math.abs(base) * 0.2;
  const randomOffset = Math.random() * variance * 2 - variance;
  const damage = Math.max(0, Math.floor(base + randomOffset));

  const hit = Math.random() * 100 < 90;
  const critical = Math.random() * 100 < 5;

  return {
    damage: critical ? Math.floor(damage * 1.5) : damage,
    hit,
    critical,
  };
}
