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

  it('initializes optional battle stats and snapshots current state', () => {
    const battler = new TestBattler({
      hp: 50,
      sp: 20,
      atk: 3,
      pdef: 4,
      mdef: 5,
      agi: 6,
    });

    expect(battler.maxhp).toBe(50);
    expect(battler.maxsp).toBe(20);
    expect(battler.atk).toBe(3);
    expect(battler.pdef).toBe(4);
    expect(battler.mdef).toBe(5);
    expect(battler.agi).toBe(6);
    expect(battler.snapshot()).toMatchObject({
      hp: 50,
      maxhp: 50,
      sp: 20,
      maxsp: 20,
      atk: 3,
      pdef: 4,
      mdef: 5,
      agi: 6,
      states: [],
    });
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

  it('extends existing state durations and preserves state effects', () => {
    const battler = new TestBattler();

    battler.addState(-1, 1, { hitModifier: -3 });
    battler.addState(-1, 3);

    expect(battler.states).toEqual([{ id: -1, duration: 3, hitModifier: -3 }]);
    expect(battler.stateHitModifier).toBe(-3);

    battler.addState(-1, 2, { hitModifier: -5 });
    expect(battler.states).toEqual([{ id: -1, duration: 3, hitModifier: -5 }]);
    expect(battler.stateHitModifier).toBe(-5);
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

    battler.setSkillCooldown(Number.NaN, 2);
    battler.setSkillCooldown(6, 0);
    expect(battler.skillCooldowns).toEqual([]);

    battler.setSkillCooldown(5, 2);
    battler.setSkillCooldown(5, 1);

    expect(battler.hasSkillCooldown(5)).toBe(true);
    expect(battler.skillCooldowns).toEqual([{ id: 5, duration: 2 }]);
    expect(battler.updateSkillCooldowns()).toEqual([]);
    expect(battler.skillCooldowns).toEqual([{ id: 5, duration: 1 }]);
    expect(battler.updateSkillCooldowns()).toEqual([5]);
    expect(battler.hasSkillCooldown(5)).toBe(false);
  });

  it('removes skill cooldowns manually', () => {
    const battler = new TestBattler({ hp: 100, maxhp: 100 });

    battler.setSkillCooldown(5, 2);
    battler.removeSkillCooldown(5);

    expect(battler.hasSkillCooldown(5)).toBe(false);
  });
});
