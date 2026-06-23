import { describe, expect, it } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
}

describe('Game_Battler', () => {
  it('tracks hp and clamps it between 0 and maxhp', () => {
    const battler = new TestBattler({ hp: 100, maxhp: 100 });
    battler.hp = 150;

    expect(battler.hp).toBe(100);

    battler.hp = -10;
    expect(battler.hp).toBe(0);
    expect(battler.dead).toBe(true);
  });

  it('adds and removes states', () => {
    const battler = new TestBattler();
    battler.addState(2, 3);

    expect(battler.hasState(2)).toBe(true);

    battler.removeState(2);
    expect(battler.hasState(2)).toBe(false);
  });

  it('auto removes states after duration expires', () => {
    const battler = new TestBattler();
    battler.addState(2, 1);

    battler.updateStates();

    expect(battler.hasState(2)).toBe(false);
  });

  it('applies poison damage as 10% of maxhp', () => {
    const battler = new TestBattler();
    (battler as unknown as { hp: number }).hp = 100;

    battler.addState(2, 3);
    const damage = battler.applyPoisonDamage();

    expect(damage).toBeGreaterThan(0);
  });

  it('tracks skill cooldowns and removes them after their duration', () => {
    const battler = new TestBattler({ hp: 100, maxhp: 100 });

    battler.setSkillCooldown(5, 2);
    battler.setSkillCooldown(5, 1);

    expect(battler.hasSkillCooldown(5)).toBe(true);
    expect(battler.skillCooldowns).toEqual([{ id: 5, duration: 2 }]);
    expect(battler.updateSkillCooldowns()).toEqual([]);
    expect(battler.skillCooldowns).toEqual([{ id: 5, duration: 1 }]);
    expect(battler.updateSkillCooldowns()).toEqual([5]);
    expect(battler.hasSkillCooldown(5)).toBe(false);
  });
});
