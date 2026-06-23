import { calculateDamage, type DamageActionType } from './damage';
import {
  applyMagicStateFromSkill,
  StateManager,
  STATE_BUSY,
  STATE_GUARD,
  type MagicStateResult,
} from './states';
import type { Game_Battler } from '../../data/battle/Game_Battler';
import type { EquipItem, KungfuProgress } from '../../data/Game_Actor';
import type { RPG_Item } from '../../data/rpg/RPG_Item';
import type { RPG_Skill } from '../../data/rpg/RPG_Skill';
import gmudKungfuJson from '../../../public/data/GmudKungfu.json';

export type ActionKind = 'attack' | 'guard' | 'escape' | 'skill' | 'item';

export interface Action {
  kind: ActionKind;
  target?: Game_Battler;
  skill?: RPG_Skill;
  item?: RPG_Item;
}

export interface ActionResult {
  kind: ActionKind;
  hit: boolean;
  damage: number;
  healed: number;
  escaped: boolean;
  critical: boolean;
  resourceFailure?: SkillResourceFailure;
  skillFailure?: SkillUseFailure;
  magicState?: MagicStateResult;
}

interface KungfuCapableBattler extends Game_Battler {
  readonly kungfuList?: readonly KungfuProgress[];
  readonly equips?: readonly (EquipItem | null)[];
  readonly parryKungfuId?: number;
}

export type SkillResourceFailure = 'hp' | 'fp' | 'mp';
export type SkillUseFailure = 'busy' | 'target-busy' | 'cooldown' | 'crash';

const BASIC_INTERNAL_KUNGFU_ID = 1;
const BASIC_HAND_KUNGFU_ID = 2;
const BASIC_MAGIC_KUNGFU_ID = 8;
const BASIC_DODGE_KUNGFU_ID = 9;
const BASIC_PARRY_KUNGFU_ID = 10;
const SPECIAL_KUNGFU_ID_MIN = 12;
const WEAPON_KUNGFU_TYPE_OFFSET = 3;
const STATIC_SKILL_COOLDOWNS = new Map([
  [3, 7],
  [4, 7],
  [5, 7],
  [6, 6],
  [8, 9],
  [11, 5],
  [12, 7],
  [15, 2],
  [16, 2],
  [19, 6],
  [21, 6],
  [22, 5],
  [23, 10],
  [25, 5],
  [26, 11],
]);

interface KungfuData {
  type?: number;
  skill?: unknown;
}

const GMUD_KUNGFU = gmudKungfuJson as readonly (KungfuData | null)[];

export function executeAction(
  battler: Game_Battler,
  target: Game_Battler,
  action: Action,
): ActionResult {
  const states = new StateManager(battler);

  switch (action.kind) {
    case 'attack':
      return executeAttack(battler, target, states);
    case 'guard':
      battler.addState(STATE_GUARD, 1);
      return { kind: 'guard', hit: true, damage: 0, healed: 0, escaped: false, critical: false };
    case 'escape':
      return { kind: 'escape', hit: true, damage: 0, healed: 0, escaped: Math.random() < 0.5, critical: false };
    case 'skill': {
      const skill = action.skill;
      if (!skill) {
        return { kind: 'skill', hit: false, damage: 0, healed: 0, escaped: false, critical: false };
      }
      const skillFailure = skillUseFailure(battler, target, skill);
      if (skillFailure != null) {
        return {
          kind: 'skill',
          hit: false,
          damage: 0,
          healed: 0,
          escaped: false,
          critical: false,
          skillFailure,
        };
      }
      const resourceFailure = skillResourceFailure(battler, skill);
      if (resourceFailure != null) {
        return {
          kind: 'skill',
          hit: false,
          damage: 0,
          healed: 0,
          escaped: false,
          critical: false,
          resourceFailure,
        };
      }
      applySkillCost(battler, skill);
      if (skill.id === 31) {
        battler.addState(STATE_BUSY, 1);
      }
      applySkillCooldown(battler, skill);
      const result = calculateDamage(
        { atk: battler.atk, intF: magicalSkillPower(battler, skill) },
        { pdef: target.pdef, mdef: target.mdef },
        'magical',
        { hitRate: magicalSkillHitRate(battler, target, skill) },
      );
      if (result.hit) {
        target.hp -= result.damage;
      }
      const magicState = applyMagicStateFromSkill(battler, target, skill, result.hit);
      return {
        kind: 'skill',
        ...result,
        healed: 0,
        escaped: false,
        magicState: magicState.applied ? magicState : undefined,
      };
    }
    case 'item': {
      const item = action.item;
      if (!item) {
        return { kind: 'item', hit: true, damage: 0, healed: 0, escaped: false, critical: false };
      }
      const hpHeal = Math.floor((battler.maxhp * item.hpEffect) / 100) + item.hpEffect;
      const spHeal = Math.floor((battler.maxsp * item.spEffect) / 100) + item.spEffect;
      battler.hp += hpHeal;
      battler.sp += spHeal;
      return { kind: 'item', hit: true, damage: 0, healed: hpHeal + spHeal, escaped: false, critical: false };
    }
    default:
      return { kind: action.kind, hit: false, damage: 0, healed: 0, escaped: false, critical: false };
  }
}

function executeAttack(
  battler: Game_Battler,
  target: Game_Battler,
  states: StateManager,
): ActionResult {
  const actionType: DamageActionType = 'physical';
  const result = calculateDamage(
    { atk: physicalAttackValue(battler), intF: 0 },
    { pdef: target.pdef, mdef: target.mdef },
    actionType,
    { hitRate: physicalAttackHitRate(battler, target) },
  );

  if (result.hit) {
    let damage = result.damage;
    if (states.isGuarding()) {
      damage = Math.floor(damage * 0.5);
    }
    target.hp -= damage;

    if (new StateManager(target).canCounter()) {
      const counterDamage = Math.floor(damage * 0.5);
      battler.hp -= counterDamage;
    }
  }

  return { kind: 'attack', ...result, healed: 0, escaped: false };
}

export function physicalAttackValue(battler: Game_Battler): number {
  return battler.atk + Math.floor(equippedAttackKungfuLevel(battler) / 2);
}

export function magicalSkillPower(battler: Game_Battler, skill: RPG_Skill): number {
  return skill.intF + Math.floor(equippedMagicKungfuLevel(battler) / 2);
}

export function magicalSkillHitRate(
  battler: Game_Battler,
  target: Game_Battler,
  skill: RPG_Skill,
): number {
  const baseHit = magicSkillBaseHit(skill);
  const magicLevel = equippedMagicKungfuLevel(battler);
  const userExp = battlerExperience(battler);
  const targetExp = battlerExperience(target);
  const userBase = (userExp / 500_000 + 1) * magicLevel ** 3 + userExp;
  const userPower = userBase * Math.max(20, Math.min(500, baseHit)) / 100;
  const targetPower = targetExp * 4 / 3;
  const total = userPower + targetPower;
  if (total <= 0) {
    return normalizedHitRate(skill.hitRating);
  }
  const evasionRate = targetPower * 100 / total;
  return normalizedHitRate(100 - evasionRate);
}

export function skillFpCost(battler: Game_Battler, skill: RPG_Skill): number {
  switch (skill.id) {
    case 5:
      return effectiveKungfuLevelForId(battler, 18) < 120 ? 200 : 400;
    case 8:
      return effectiveKungfuLevelForId(battler, 24) < 150 ? 550 : 850;
    case 23:
      return Math.max(0, Math.min(
        250 + Math.floor((effectiveKungfuLevelForId(battler, 39) - 90) / 30) * 150,
        600,
      ));
    case 24:
      return effectiveKungfuLevelForId(battler, 41) < 90 ? 150 : 250;
    default:
      return Math.max(0, skill.fpCost);
  }
}

export function skillMpCost(battler: Game_Battler, skill: RPG_Skill): number {
  if (skill.id > 0 && skill.id < 29) {
    return 0;
  }
  if (skill.mpCost > 0) {
    return skill.mpCost;
  }
  const baseMpCost = Number(skill.magicData[0]);
  if (!Number.isFinite(baseMpCost) || baseMpCost <= 0) {
    return 0;
  }
  return Math.max(0, battlerMpPlus(battler) + Math.floor(baseMpCost));
}

export function availableSpecialSkillIds(battler: Game_Battler): number[] {
  const ids = [
    equippedAttackKungfuId(battler),
    equippedSpecialKungfuIdByType(battler, BASIC_DODGE_KUNGFU_ID),
    equippedSpecialKungfuIdByType(battler, BASIC_INTERNAL_KUNGFU_ID),
    equippedSpecialKungfuIdByType(battler, BASIC_MAGIC_KUNGFU_ID),
  ];
  const result: number[] = [];
  for (const kungfuId of ids) {
    for (const skillId of specialSkillIdsForKungfu(kungfuId)) {
      if (skillId > 0 && !result.includes(skillId)) {
        result.push(skillId);
      }
    }
  }
  return result;
}

export function physicalAttackHitRate(
  battler: Game_Battler,
  target: Game_Battler,
): number {
  const attackPower = kungfuPower(battler, 'attack');
  const dodgePower = kungfuPower(target, 'dodge');
  const parryPower = kungfuPower(target, 'parry');
  return contestHitRate(attackPower, dodgePower) * contestHitRate(attackPower, parryPower) * 100;
}

export function equippedAttackKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  const weapon = kungfuBattler.equips?.[0];
  if (weapon == null) {
    return effectiveHandKungfuLevel(list);
  }
  return effectiveWeaponKungfuLevel(list, weapon);
}

function equippedAttackKungfuId(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  const weapon = kungfuBattler.equips?.[0];
  if (weapon == null) {
    return equippedSpecialKungfuOfType(list, BASIC_HAND_KUNGFU_ID)?.id ??
      BASIC_HAND_KUNGFU_ID;
  }
  const matched = equippedWeaponAttackKungfu(list, weapon);
  if (matched) {
    return matched.id;
  }
  const weaponType = numericType(weapon.type);
  return weaponType == null ? 0 : weaponType + WEAPON_KUNGFU_TYPE_OFFSET;
}

function equippedSpecialKungfuIdByType(
  battler: Game_Battler,
  kungfuType: number,
): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  return equippedSpecialKungfuOfType(list, kungfuType)?.id ?? kungfuType;
}

export function equippedHandKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list) || kungfuBattler.equips?.[0] != null) {
    return 0;
  }
  return effectiveHandKungfuLevel(list);
}

export function equippedInternalKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  return effectiveKungfuLevelByType(list, BASIC_INTERNAL_KUNGFU_ID);
}

export function equippedMagicKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  return effectiveKungfuLevelByType(list, BASIC_MAGIC_KUNGFU_ID);
}

export function equippedDodgeKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  return effectiveKungfuLevelByType(list, BASIC_DODGE_KUNGFU_ID);
}

export function equippedParryKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  const basicLevel = Math.floor(levelForKungfu(list, BASIC_PARRY_KUNGFU_ID) / 2);
  const weapon = kungfuBattler.equips?.[0];
  const parryKungfuId = kungfuBattler.parryKungfuId === undefined
    ? undefined
    : normalizedKungfuId(kungfuBattler.parryKungfuId);
  return basicLevel + matchedParryAttackKungfuLevel(
    list,
    weapon,
    parryKungfuId,
  );
}

function effectiveHandKungfuLevel(list: readonly KungfuProgress[]): number {
  return effectiveKungfuLevelByType(list, BASIC_HAND_KUNGFU_ID);
}

function effectiveWeaponKungfuLevel(
  list: readonly KungfuProgress[],
  weapon: EquipItem,
): number {
  const weaponType = numericType(weapon.type);
  if (weaponType == null) {
    return 0;
  }
  const kungfuType = weaponType + WEAPON_KUNGFU_TYPE_OFFSET;
  const basicLevel = Math.floor(levelForKungfu(list, kungfuType) / 2);
  const equipped = equippedSpecialKungfuOfType(list, kungfuType);
  return basicLevel + (equipped?.level ?? 0);
}

function effectiveKungfuLevelByType(
  list: readonly KungfuProgress[],
  kungfuType: number,
): number {
  const basicLevel = Math.floor(levelForKungfu(list, kungfuType) / 2);
  const equipped = equippedSpecialKungfuOfType(list, kungfuType);
  return basicLevel + (equipped?.level ?? 0);
}

function matchedParryAttackKungfuLevel(
  list: readonly KungfuProgress[],
  weapon: EquipItem | null | undefined,
  parryKungfuId?: number,
): number {
  const matched = weapon == null
    ? equippedSpecialKungfuOfType(list, BASIC_HAND_KUNGFU_ID)
    : equippedWeaponAttackKungfu(list, weapon);
  if (!matched) {
    return 0;
  }
  if (parryKungfuId != null && matched.id !== parryKungfuId) {
    return 0;
  }
  return matched.level;
}

function equippedWeaponAttackKungfu(
  list: readonly KungfuProgress[],
  weapon: EquipItem,
): KungfuProgress | undefined {
  if (weapon == null) {
    return undefined;
  }
  const weaponType = numericType(weapon.type);
  if (weaponType == null) {
    return undefined;
  }
  const kungfuType = weaponType + WEAPON_KUNGFU_TYPE_OFFSET;
  return equippedSpecialKungfuOfType(list, kungfuType);
}

function skillResourceFailure(
  battler: Game_Battler,
  skill: RPG_Skill,
): SkillResourceFailure | null {
  if (battler.hp < skill.hpCost) {
    return 'hp';
  }
  if (battler.sp < skillFpCost(battler, skill)) {
    return 'fp';
  }
  if (battlerMp(battler) < skillMpCost(battler, skill)) {
    return 'mp';
  }
  return null;
}

function skillUseFailure(
  battler: Game_Battler,
  target: Game_Battler,
  skill: RPG_Skill,
): SkillUseFailure | null {
  if (battler.hasState(STATE_BUSY)) {
    return 'busy';
  }
  if (target.hasState(STATE_BUSY) && skill.skillType === 1) {
    return 'target-busy';
  }
  const blockedByCrash = skill.crashSkill.some(
    (skillId) => battler.hasState(skillId) || battler.hasSkillCooldown(skillId),
  );
  if (blockedByCrash) {
    return 'crash';
  }
  if (battler.hasSkillCooldown(skill.id)) {
    return 'cooldown';
  }
  return null;
}

function applySkillCooldown(battler: Game_Battler, skill: RPG_Skill): void {
  const turns = skillCooldownTurns(skill);
  if (turns > 0) {
    battler.setSkillCooldown(skill.id, turns);
  }
}

function skillCooldownTurns(skill: RPG_Skill): number {
  const staticTurns = STATIC_SKILL_COOLDOWNS.get(skill.id);
  if (staticTurns != null) {
    return staticTurns;
  }
  return skill.id > 0 && skill.id < 29 ? 1 : 0;
}

function applySkillCost(battler: Game_Battler, skill: RPG_Skill): void {
  battler.hp -= skill.hpCost;
  battler.sp -= skillFpCost(battler, skill);
  const mpCost = skillMpCost(battler, skill);
  if (mpCost > 0) {
    setBattlerMp(battler, battlerMp(battler) - mpCost);
  }
}

function equippedSpecialKungfuOfType(
  list: readonly KungfuProgress[],
  kungfuType: number,
): KungfuProgress | undefined {
  return list.find(
    (entry) =>
      entry.equipped &&
      entry.id >= SPECIAL_KUNGFU_ID_MIN &&
      kungfuTypeForId(entry.id) === kungfuType,
  );
}

function kungfuTypeForId(kungfuId: number): number | null {
  return numericType(GMUD_KUNGFU[kungfuId]?.type);
}

function specialSkillIdsForKungfu(kungfuId: number): number[] {
  if (kungfuId <= 0) {
    return [];
  }
  const skill = GMUD_KUNGFU[kungfuId]?.skill;
  if (!Array.isArray(skill)) {
    return [];
  }
  return skill
    .map((entry) => normalizedKungfuId(entry))
    .filter((entry) => entry > 0);
}

function numericType(value: unknown): number | null {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    return null;
  }
  return Math.floor(number);
}

function normalizedKungfuId(value: unknown): number {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return 0;
  }
  return Math.floor(number);
}

function magicSkillBaseHit(skill: RPG_Skill): number {
  const magicDataHit = Array.isArray(skill.magicData) ? Number(skill.magicData[2]) : NaN;
  return Number.isFinite(magicDataHit) && magicDataHit > 0 ? magicDataHit : skill.hitRating;
}

function normalizedHitRate(value: number): number {
  if (!Number.isFinite(value)) {
    return 90;
  }
  return Math.max(0, Math.min(100, value));
}

function kungfuPower(
  battler: Game_Battler,
  type: 'attack' | 'dodge' | 'parry',
): number {
  const attr1 = Math.max(0, kungfuPowerPrimaryAttribute(battler, type));
  const attr2 = kungfuPowerSecondaryFactor(battler, type);
  let expPower = battlerExperience(battler) / 100;
  if (attr1 === 0) {
    expPower /= 2;
  }
  const total = (attr1 ** 3 / 300 + expPower) * attr2 / 100;
  return Math.max(1, total);
}

function kungfuPowerPrimaryAttribute(
  battler: Game_Battler,
  type: 'attack' | 'dodge' | 'parry',
): number {
  switch (type) {
    case 'attack':
      return battlerHit(battler) + equippedAttackKungfuLevel(battler);
    case 'dodge':
      return battlerEva(battler) + equippedDodgeKungfuLevel(battler);
    case 'parry':
      return battlerEva(battler) + equippedParryKungfuLevel(battler);
  }
}

function kungfuPowerSecondaryFactor(
  battler: Game_Battler,
  type: 'attack' | 'dodge' | 'parry',
): number {
  switch (type) {
    case 'attack':
      return 100 + (battler.agi - 30) / 2;
    case 'dodge':
      return 100 + (battlerInt(battler) - 30) / 2;
    case 'parry':
      return 100 + (battlerStr(battler) - 30) / 2;
  }
}

function contestHitRate(attackPower: number, defensePower: number): number {
  const total = attackPower + defensePower;
  if (total <= 0) {
    return 1;
  }
  return Math.max(0, Math.min(1, attackPower / total));
}

function battlerExperience(battler: Game_Battler): number {
  return Math.max(0, numberProperty(battler, 'exp') ?? 0);
}

function battlerHit(battler: Game_Battler): number {
  const base = numberProperty(battler, 'hit') ?? battler.agi;
  return Math.max(0, base + battler.stateHitModifier);
}

function battlerEva(battler: Game_Battler): number {
  return Math.max(0, numberProperty(battler, 'eva') ?? battler.agi);
}

function battlerStr(battler: Game_Battler): number {
  return Math.max(0, numberProperty(battler, 'str') ?? battler.atk);
}

function battlerInt(battler: Game_Battler): number {
  return Math.max(0, numberProperty(battler, 'int') ?? battler.mdef);
}

function numberProperty(battler: Game_Battler, key: string): number | null {
  const value = (battler as unknown as Record<string, unknown>)[key];
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return null;
  }
  return number;
}

function battlerMp(battler: Game_Battler): number {
  return Math.max(0, numberProperty(battler, 'mp') ?? 0);
}

function battlerMpPlus(battler: Game_Battler): number {
  return Math.max(
    0,
    numberProperty(battler, 'mpPlus') ??
      numberProperty(battler, 'mp_plus') ??
      0,
  );
}

function setBattlerMp(battler: Game_Battler, value: number): void {
  (battler as unknown as Record<string, unknown>).mp = Math.max(0, value);
}

function levelForKungfu(
  list: readonly KungfuProgress[],
  kungfuId: number,
): number {
  const entry = list.find((item) => item.id === kungfuId);
  return entry?.level ?? 0;
}

function effectiveKungfuLevelForId(
  battler: Game_Battler,
  kungfuId: number,
): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  const type = kungfuTypeForId(kungfuId);
  if (type == null) {
    return levelForKungfu(list, kungfuId);
  }
  const basicLevel = Math.floor(levelForKungfu(list, type) / 2);
  const specialLevel = kungfuId >= SPECIAL_KUNGFU_ID_MIN
    ? levelForKungfu(list, kungfuId)
    : 0;
  return basicLevel + specialLevel;
}
