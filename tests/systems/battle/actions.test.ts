import { describe, expect, it, vi } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import { Game_Actor, type EquipItem, type KungfuProgress } from '../../../src/data/Game_Actor';
import {
  availableSpecialSkillIds,
  equippedDodgeKungfuLevel,
  equippedInternalKungfuLevel,
  equippedMagicKungfuLevel,
  equippedParryKungfuLevel,
  equippedAttackKungfuLevel,
  executeAction,
  magicalSkillHitRate,
  magicalSkillPower,
  physicalAttackHitRate,
  physicalAttackValue,
  skillFpCost,
  skillMpCost,
} from '../../../src/systems/battle/actions';
import { RPG_Item } from '../../../src/data/rpg/RPG_Item';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';
import { STATE_BUSY, STATE_MAGIC_HIT_DOWN } from '../../../src/systems/battle/states';
import actorsJson from '../../../public/data/Actors.json';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
}

class KungfuTestBattler extends TestBattler {
  readonly kungfuList: KungfuProgress[] = [];
  readonly equips: (EquipItem | null)[] = [null, null, null, null, null];
  exp = 0;
  hit = 0;
  eva = 0;
  str = 30;
  int = 30;
  parryKungfuId?: number;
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

  it('uses dodge and basic parry kungfu to lower physical attack hit rate', () => {
    const attacker = new KungfuTestBattler({ atk: 30, agi: 30 });
    attacker.hit = 30;
    attacker.kungfuList.push(
      { id: 2, level: 20, points: 0, equipped: false },
      { id: 12, level: 20, points: 0, equipped: true },
    );
    const openTarget = new KungfuTestBattler({ atk: 30, agi: 30, mdef: 30 });
    const evasiveTarget = new KungfuTestBattler({ atk: 30, agi: 30, mdef: 30 });
    evasiveTarget.eva = 30;
    evasiveTarget.kungfuList.push(
      { id: 9, level: 100, points: 0, equipped: false },
      { id: 15, level: 80, points: 0, equipped: true },
      { id: 10, level: 40, points: 0, equipped: false },
    );

    expect(equippedDodgeKungfuLevel(evasiveTarget)).toBe(130);
    expect(equippedParryKungfuLevel(evasiveTarget)).toBe(20);
    expect(physicalAttackHitRate(attacker, evasiveTarget)).toBeLessThan(
      physicalAttackHitRate(attacker, openTarget),
    );
  });

  it('adds matching hand kungfu to parry level when unarmed', () => {
    const defender = new KungfuTestBattler({ atk: 30, agi: 30 });
    defender.kungfuList.push(
      { id: 10, level: 20, points: 0, equipped: false },
      { id: 2, level: 10, points: 0, equipped: false },
      { id: 12, level: 30, points: 0, equipped: true },
    );

    expect(equippedParryKungfuLevel(defender)).toBe(40);
  });

  it('requires the independent parry slot to match the unarmed attack kungfu', () => {
    const defender = new KungfuTestBattler({ atk: 30, agi: 30 });
    defender.kungfuList.push(
      { id: 10, level: 20, points: 0, equipped: false },
      { id: 12, level: 30, points: 0, equipped: true },
    );

    defender.parryKungfuId = 10;
    expect(equippedParryKungfuLevel(defender)).toBe(10);

    defender.parryKungfuId = 12;
    expect(equippedParryKungfuLevel(defender)).toBe(40);
  });

  it('does not add actor attack kungfu to parry when the parry slot is empty', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(10, 20);
    actor.learnKungfu(2, 10);
    actor.learnKungfu(12, 30);
    actor.setKungfuEquipped(12, true);

    expect(equippedParryKungfuLevel(actor)).toBe(10);

    actor.setParryKungfu(12);
    expect(equippedParryKungfuLevel(actor)).toBe(40);
  });

  it('adds only weapon-matched attack kungfu to parry level while armed', () => {
    const defender = new KungfuTestBattler({ atk: 30, agi: 30 });
    defender.equips[0] = { id: 1, name: '菜刀', atk: 17, type: 1 };
    defender.kungfuList.push(
      { id: 10, level: 20, points: 0, equipped: false },
      { id: 3, level: 10, points: 0, equipped: false },
      { id: 33, level: 30, points: 0, equipped: true },
    );

    expect(equippedParryKungfuLevel(defender)).toBe(10);

    defender.kungfuList.push(
      { id: 4, level: 10, points: 0, equipped: false },
      { id: 18, level: 25, points: 0, equipped: true },
    );

    expect(equippedParryKungfuLevel(defender)).toBe(35);
  });

  it('misses physical attacks when dodge and parry beat attack power', () => {
    const attacker = new KungfuTestBattler({ hp: 100, maxhp: 100, atk: 30, agi: 30 });
    const defender = new KungfuTestBattler({
      hp: 100,
      maxhp: 100,
      atk: 30,
      pdef: 0,
      agi: 30,
      mdef: 30,
    });
    defender.eva = 500;
    defender.kungfuList.push(
      { id: 9, level: 200, points: 0, equipped: false },
      { id: 15, level: 200, points: 0, equipped: true },
      { id: 10, level: 200, points: 0, equipped: false },
    );

    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      const result = executeAction(attacker, defender, { kind: 'attack' });

      expect(result.hit).toBe(false);
      expect(defender.hp).toBe(100);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('adds equipped magic kungfu level to magical skill power', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.gainMaxSp(100);
    actor.learnKungfu(8, 10);
    actor.learnKungfu(52, 20);
    actor.setKungfuEquipped(52, true);
    const skill = new RPG_Skill({ sp_cost: 20, int_f: 80, hit: 100 });
    const defender = new TestBattler({ hp: 200, maxhp: 200, mdef: 0 });
    const expectedPower = 92;

    expect(equippedMagicKungfuLevel(actor)).toBe(25);
    expect(magicalSkillPower(actor, skill)).toBe(expectedPower);

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const result = executeAction(actor, defender, { kind: 'skill', skill });

      expect(result.hit).toBe(true);
      expect(result.damage).toBe(expectedPower);
      expect(defender.hp).toBe(200 - expectedPower);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('applies magic-data special states during skill actions', () => {
    const caster = new KungfuTestBattler({ hp: 100, maxhp: 100, sp: 100, maxsp: 100, mdef: 30 });
    caster.kungfuList.push(
      { id: 8, level: 80, points: 0, equipped: false },
      { id: 52, level: 40, points: 0, equipped: true },
    );
    const target = new KungfuTestBattler({ hp: 200, maxhp: 200, mdef: 0 });
    const skill = new RPG_Skill({
      id: 31,
      name: '掌心雷',
      sp_cost: 0,
      int_f: 80,
      hit: 100,
      animation1_id: 0,
      animation2_id: 0,
      occasion: 1,
      magic_data: [0, 0, 100, 100, 1, 1, 1, 0, 0, 10],
    });

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const result = executeAction(caster, target, { kind: 'skill', skill });

      expect(result.hit).toBe(true);
      expect(result.magicState?.stateId).toBe(STATE_MAGIC_HIT_DOWN);
      expect(result.magicState?.hitModifier).toBe(-4);
      expect(target.hasState(STATE_MAGIC_HIT_DOWN)).toBe(true);
      expect(target.stateHitModifier).toBe(-4);
      expect(caster.hasState(STATE_BUSY)).toBe(true);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('calculates internal and magical kungfu effective levels separately', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(1, 10);
    actor.learnKungfu(16, 20);
    actor.setKungfuEquipped(16, true);
    actor.learnKungfu(8, 12);
    actor.learnKungfu(52, 18);
    actor.setKungfuEquipped(52, true);

    expect(equippedInternalKungfuLevel(actor)).toBe(25);
    expect(equippedMagicKungfuLevel(actor)).toBe(24);
  });

  it('derives special battle skills from equipped kungfu', () => {
    const actor = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    actor.learnKungfu(8, 80);
    actor.learnKungfu(52, 30);
    actor.setKungfuEquipped(52, true);

    expect(availableSpecialSkillIds(actor)).toEqual([29, 30, 31, 32]);
  });

  it('lowers magical skill hit rate against high experience targets', () => {
    const caster = new KungfuTestBattler({ mdef: 30 });
    caster.kungfuList.push(
      { id: 8, level: 20, points: 0, equipped: false },
      { id: 52, level: 20, points: 0, equipped: true },
    );
    const noviceTarget = new KungfuTestBattler({ mdef: 30 });
    const veteranTarget = new KungfuTestBattler({ mdef: 30 });
    veteranTarget.exp = 10_000_000;
    const skill = new RPG_Skill({
      hit: 100,
      magic_data: [0, 0, 100],
    });

    expect(magicalSkillHitRate(caster, noviceTarget, skill)).toBe(100);
    expect(magicalSkillHitRate(caster, veteranTarget, skill)).toBeLessThan(100);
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

  it('records and respects Ruby skill cooldowns', () => {
    const attacker = new TestBattler({ hp: 100, maxhp: 100, sp: 100, maxsp: 100 });
    const defender = new TestBattler({ hp: 200, maxhp: 200, mdef: 0 });
    const skill = new RPG_Skill({ id: 3, fp_cost: 0, int_f: 40, hit: 100 });

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const first = executeAction(attacker, defender, { kind: 'skill', skill });
      const hpAfterFirst = defender.hp;
      const second = executeAction(attacker, defender, { kind: 'skill', skill });

      expect(first.skillFailure).toBeUndefined();
      expect(attacker.skillCooldowns).toEqual([{ id: 3, duration: 7 }]);
      expect(second.skillFailure).toBe('cooldown');
      expect(defender.hp).toBe(hpAfterFirst);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('blocks skills while busy, when control targets are busy, or crash skills are active', () => {
    const attacker = new TestBattler({ hp: 100, maxhp: 100, sp: 100, maxsp: 100 });
    const defender = new TestBattler({ hp: 100, maxhp: 100, mdef: 0 });
    const skill = new RPG_Skill({ id: 10, fp_cost: 0, int_f: 40, hit: 100 });
    const controlSkill = new RPG_Skill({ id: 11, fp_cost: 0, int_f: 40, hit: 100, type: 1 });
    const crashSkill = new RPG_Skill({
      id: 12,
      fp_cost: 0,
      int_f: 40,
      hit: 100,
      crash_skill: [10],
    });

    attacker.addState(STATE_BUSY, 1);
    expect(executeAction(attacker, defender, { kind: 'skill', skill }).skillFailure).toBe('busy');

    attacker.removeState(STATE_BUSY);
    defender.addState(STATE_BUSY, 1);
    expect(executeAction(attacker, defender, { kind: 'skill', skill: controlSkill }).skillFailure).toBe('target-busy');

    defender.removeState(STATE_BUSY);
    attacker.setSkillCooldown(10, 2);
    expect(executeAction(attacker, defender, { kind: 'skill', skill: crashSkill }).skillFailure).toBe('crash');
  });

  it('consumes Ruby special-skill hp, fp, and mp costs', () => {
    const attacker = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    attacker.gainMaxSp(500);
    attacker.restore({ maxmp: 600, mp: 600 });
    const hpBefore = attacker.hp;
    const defender = new TestBattler({ hp: 500, maxhp: 500, mdef: 0 });
    const skill = new RPG_Skill({
      id: 35,
      hp_cost: 50,
      fp_cost: 150,
      mp_cost: 300,
      int_f: 80,
      hit: 100,
    });

    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const result = executeAction(attacker, defender, { kind: 'skill', skill });

      expect(result.resourceFailure).toBeUndefined();
      expect(attacker.hp).toBe(hpBefore - 50);
      expect(attacker.sp).toBe(350);
      expect(attacker.mp).toBe(300);
      expect(defender.hp).toBeLessThan(500);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('does not execute a skill when fp is insufficient', () => {
    const attacker = new TestBattler({ hp: 100, maxhp: 100, sp: 20, maxsp: 20, atk: 30 });
    const defender = new TestBattler({ hp: 100, maxhp: 100, mdef: 0 });
    const skill = new RPG_Skill({ fp_cost: 50, int_f: 80, hit: 100 });

    const result = executeAction(attacker, defender, { kind: 'skill', skill });

    expect(result.resourceFailure).toBe('fp');
    expect(attacker.sp).toBe(20);
    expect(defender.hp).toBe(100);
  });

  it('uses Ruby dynamic fp and magic-data mp costs', () => {
    const attacker = new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
    attacker.restore({ maxmp: 200, mp: 120 });
    attacker.learnKungfu(4, 40);
    attacker.learnKungfu(18, 70);
    attacker.learnKungfu(8, 80);
    attacker.learnKungfu(29, 30);
    const willowSkill = new RPG_Skill({ id: 5, fp_cost: 200 });
    const magicSkill = new RPG_Skill({
      id: 29,
      hp_cost: 50,
      mp_cost: 0,
      magic_data: [150, 30, 100],
      int_f: 80,
      hit: 100,
    });
    const defender = new TestBattler({ hp: 100, maxhp: 100, mdef: 0 });

    expect(skillFpCost(attacker, willowSkill)).toBe(200);
    expect(skillMpCost(attacker, magicSkill)).toBe(150);

    const result = executeAction(attacker, defender, { kind: 'skill', skill: magicSkill });

    expect(result.resourceFailure).toBe('mp');
    expect(attacker.hp).toBe(attacker.maxhp);
    expect(attacker.mp).toBe(120);
    expect(defender.hp).toBe(100);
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
