import { describe, expect, it, vi } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import { Game_Actor } from '../../../src/data/Game_Actor';
import {
  equippedAttackKungfuLevel,
  executeAction,
  physicalAttackValue,
} from '../../../src/systems/battle/actions';
import { RPG_Item } from '../../../src/data/rpg/RPG_Item';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';
import actorsJson from '../../../public/data/Actors.json';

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

  it('adds equipped hand kungfu level to physical attack damage', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(2, 10);
    actor.learnKungfu(12, 20);
    actor.setKungfuEquipped(12, true);
    const defender = new TestBattler({ hp: 200, maxhp: 200, pdef: 0 });
    const expectedAtk = actor.atk + 12;

    expect(physicalAttackValue(actor)).toBe(expectedAtk);

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const result = executeAction(actor, defender, { kind: 'attack' });

      expect(result.hit).toBe(true);
      expect(result.critical).toBe(false);
      expect(result.damage).toBe(expectedAtk * 2);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('adds matching weapon kungfu level to physical attack damage', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(3, 10);
    actor.learnKungfu(33, 20);
    actor.setKungfuEquipped(33, true);
    actor.equipByType('weapon', { id: 15, name: '长剑', atk: 25, type: 0 });
    const defender = new TestBattler({ hp: 300, maxhp: 300, pdef: 0 });
    const expectedKungfuLevel = 25;
    const expectedAtk = actor.atk + Math.floor(expectedKungfuLevel / 2);

    expect(equippedAttackKungfuLevel(actor)).toBe(expectedKungfuLevel);
    expect(physicalAttackValue(actor)).toBe(expectedAtk);

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const result = executeAction(actor, defender, { kind: 'attack' });

      expect(result.hit).toBe(true);
      expect(result.critical).toBe(false);
      expect(result.damage).toBe(expectedAtk * 2);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('falls back to the weapon basic kungfu when equipped kungfu mismatches weapon type', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(4, 12);
    actor.learnKungfu(33, 20);
    actor.setKungfuEquipped(33, true);
    actor.equipByType('weapon', { id: 1, name: '菜刀', atk: 17, type: 1 });
    const expectedKungfuLevel = 6;

    expect(equippedAttackKungfuLevel(actor)).toBe(expectedKungfuLevel);
    expect(physicalAttackValue(actor)).toBe(
      actor.atk + Math.floor(expectedKungfuLevel / 2),
    );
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
