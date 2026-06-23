import { describe, expect, it, vi } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import type { KungfuProgress } from '../../../src/data/Game_Actor';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';
import {
  applyMagicState,
  applyMagicStateFromSkill,
  StateManager,
  STATE_BUSY,
  STATE_MAGIC_BURN,
  STATE_MAGIC_HIT_DOWN,
  STATE_POISON,
  STATE_REGENERATION,
} from '../../../src/systems/battle/states';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
}

class MagicBattler extends TestBattler {
  readonly kungfuList: KungfuProgress[] = [];
  mp = 0;
}

describe('StateManager', () => {
  it('adds and removes states', () => {
    const battler = new TestBattler({ maxhp: 100 });
    const manager = new StateManager(battler);

    manager.add(STATE_POISON, 2);
    expect(battler.hasState(STATE_POISON)).toBe(true);

    manager.remove(STATE_POISON);
    expect(battler.hasState(STATE_POISON)).toBe(false);
  });

  it('decrements duration on update', () => {
    const battler = new TestBattler({ maxhp: 100 });
    const manager = new StateManager(battler);

    manager.add(STATE_POISON, 1);
    manager.update();

    expect(battler.hasState(STATE_POISON)).toBe(false);
  });

  it('decrements skill cooldowns on update', () => {
    const battler = new TestBattler({ maxhp: 100 });
    const manager = new StateManager(battler);

    battler.setSkillCooldown(5, 1);
    manager.update();

    expect(battler.hasSkillCooldown(5)).toBe(false);
  });

  it('applies poison damage as 10% maxhp', () => {
    const battler = new TestBattler({ hp: 100, maxhp: 100 });
    const manager = new StateManager(battler);

    manager.add(STATE_POISON, 2);
    const damage = manager.applyPoison();

    expect(damage).toBe(10);
  });

  it('applies regeneration as 5% maxhp', () => {
    const battler = new TestBattler({ hp: 50, maxhp: 100 });
    const manager = new StateManager(battler);

    manager.add(STATE_REGENERATION, 2);
    const healed = manager.applyRegeneration();

    expect(healed).toBe(5);
    expect(battler.hp).toBe(55);
  });

  it('applies magic hit-down state and drops the modifier when duration expires', () => {
    const caster = new MagicBattler({ maxhp: 100 });
    caster.kungfuList.push({ id: 52, level: 40, points: 0, equipped: true });
    const target = new TestBattler({ maxhp: 100 });

    const result = applyMagicState(caster, target, 1, 0, 0, 10);

    expect(result).toEqual({
      applied: true,
      stateId: STATE_MAGIC_HIT_DOWN,
      turns: 1,
      hitModifier: -4,
    });
    expect(target.hasState(STATE_MAGIC_HIT_DOWN)).toBe(true);
    expect(target.stateHitModifier).toBe(-4);

    new StateManager(target).update();
    expect(target.hasState(STATE_MAGIC_HIT_DOWN)).toBe(false);
    expect(target.stateHitModifier).toBe(0);
  });

  it('applies magic burn damage from the opposing magic power', () => {
    const caster = new MagicBattler({ maxhp: 100 });
    caster.kungfuList.push({ id: 52, level: 40, points: 0, equipped: true });
    caster.mp = 30;
    const target = new TestBattler({ hp: 100, maxhp: 100, sp: 10, maxsp: 10 });

    const result = applyMagicState(caster, target, 2, 0, 0, 25, () => 0);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    let damage = 0;
    try {
      damage = new StateManager(target).applyMagicBurn(caster);
    } finally {
      vi.restoreAllMocks();
    }

    expect(result.applied).toBe(true);
    expect(result.stateId).toBe(STATE_MAGIC_BURN);
    expect(result.turns).toBe(7);
    expect(damage).toBe(30);
    expect(target.hp).toBe(70);
  });

  it('applies busy state from magic data on failed Ruby-allowed skills', () => {
    const caster = new MagicBattler({ maxhp: 100 });
    caster.kungfuList.push({ id: 52, level: 40, points: 0, equipped: true });
    const target = new TestBattler({ maxhp: 100 });
    const skill = new RPG_Skill({
      id: 31,
      name: '掌心雷',
      sp_cost: 0,
      atk_f: 0,
      int_f: 0,
      hit: 100,
      animation1_id: 0,
      animation2_id: 0,
      occasion: 1,
      magic_data: [0, 0, 100, 100, 1, 1, 3, 0, 0, 10],
    });

    const result = applyMagicStateFromSkill(caster, target, skill, false, () => 0);

    expect(result.applied).toBe(true);
    expect(result.stateId).toBe(STATE_BUSY);
    expect(target.hasState(STATE_BUSY)).toBe(true);
  });
});
