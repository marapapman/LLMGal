import { describe, expect, it } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import { executeAction } from '../../../src/systems/battle/actions';
import { RPG_Item } from '../../../src/data/rpg/RPG_Item';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
}

describe('executeAction', () => {
  it('executes attack action', () => {
    const attacker = new TestBattler({ hp: 100, maxhp: 100, atk: 50 });
    const defender = new TestBattler({ hp: 100, maxhp: 100, pdef: 10 });

    const result = executeAction(attacker, defender, { kind: 'attack' });

    expect(result.kind).toBe('attack');
    expect(defender.hp).toBeLessThanOrEqual(100);
  });

  it('executes guard action and adds guard state', () => {
    const battler = new TestBattler({ maxhp: 100 });

    const result = executeAction(battler, battler, { kind: 'guard' });

    expect(result.kind).toBe('guard');
    expect(battler.hasState(5)).toBe(true);
  });

  it('executes escape action', () => {
    const battler = new TestBattler({ maxhp: 100 });

    const result = executeAction(battler, battler, { kind: 'escape' });

    expect(result.kind).toBe('escape');
    expect(typeof result.escaped).toBe('boolean');
  });

  it('executes skill action and consumes sp', () => {
    const attacker = new TestBattler({ hp: 100, maxhp: 100, sp: 100, maxsp: 100, atk: 30 });
    const defender = new TestBattler({ hp: 100, maxhp: 100, pdef: 5, mdef: 5 });
    const skill = new RPG_Skill({ sp_cost: 20, int_f: 80 });

    const result = executeAction(attacker, defender, { kind: 'skill', skill });

    expect(result.kind).toBe('skill');
    expect(attacker.sp).toBe(80);
  });

  it('executes item action and heals hp', () => {
    const battler = new TestBattler({ hp: 50, maxhp: 100, maxsp: 100 });
    const item = new RPG_Item({ recover_hp_rate: 16 });

    const result = executeAction(battler, battler, { kind: 'item', item });

    expect(result.kind).toBe('item');
    expect(result.healed).toBeGreaterThan(0);
    expect(battler.hp).toBeGreaterThan(50);
  });
});
