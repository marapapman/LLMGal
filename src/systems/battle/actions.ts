import { calculateDamage, type DamageActionType } from './damage';
import { StateManager, STATE_GUARD } from './states';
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
}

interface KungfuCapableBattler extends Game_Battler {
  readonly kungfuList?: readonly KungfuProgress[];
  readonly equips?: readonly (EquipItem | null)[];
}

const BASIC_HAND_KUNGFU_ID = 2;
const SPECIAL_KUNGFU_ID_MIN = 12;
const WEAPON_KUNGFU_TYPE_OFFSET = 3;

interface KungfuData {
  type?: number;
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
      battler.sp -= skill.spCost;
      const result = calculateDamage(
        { atk: battler.atk, intF: skill.intF },
        { pdef: target.pdef, mdef: target.mdef },
        'magical',
      );
      if (result.hit) {
        target.hp -= result.damage;
      }
      return { kind: 'skill', ...result, healed: 0, escaped: false };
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

export function equippedHandKungfuLevel(battler: Game_Battler): number {
  const kungfuBattler = battler as KungfuCapableBattler;
  const list = kungfuBattler.kungfuList;
  if (!Array.isArray(list) || kungfuBattler.equips?.[0] != null) {
    return 0;
  }
  return effectiveHandKungfuLevel(list);
}

function effectiveHandKungfuLevel(list: readonly KungfuProgress[]): number {
  const basicLevel = Math.floor(levelForKungfu(list, BASIC_HAND_KUNGFU_ID) / 2);
  const equipped = equippedSpecialKungfuOfType(list, BASIC_HAND_KUNGFU_ID);
  return basicLevel + (equipped?.level ?? 0);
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

function numericType(value: unknown): number | null {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    return null;
  }
  return Math.floor(number);
}

function levelForKungfu(
  list: readonly KungfuProgress[],
  kungfuId: number,
): number {
  const entry = list.find((item) => item.id === kungfuId);
  return entry?.level ?? 0;
}
