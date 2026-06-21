import { calculateDamage, type DamageActionType } from './damage';
import { StateManager, STATE_GUARD } from './states';
import type { Game_Battler } from '../../data/battle/Game_Battler';
import type { RPG_Item } from '../../data/rpg/RPG_Item';
import type { RPG_Skill } from '../../data/rpg/RPG_Skill';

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
}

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
      return { kind: 'guard', hit: true, damage: 0, healed: 0, escaped: false };
    case 'escape':
      return { kind: 'escape', hit: true, damage: 0, healed: 0, escaped: Math.random() < 0.5 };
    case 'skill': {
      const skill = action.skill;
      if (!skill) {
        return { kind: 'skill', hit: false, damage: 0, healed: 0, escaped: false };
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
        return { kind: 'item', hit: true, damage: 0, healed: 0, escaped: false };
      }
      const hpHeal = Math.floor((battler.maxhp * item.hpEffect) / 100) + item.hpEffect;
      const spHeal = Math.floor((battler.maxsp * item.spEffect) / 100) + item.spEffect;
      battler.hp += hpHeal;
      battler.sp += spHeal;
      return { kind: 'item', hit: true, damage: 0, healed: hpHeal + spHeal, escaped: false };
    }
    default:
      return { kind: action.kind, hit: false, damage: 0, healed: 0, escaped: false };
  }
}

function executeAttack(
  battler: Game_Battler,
  target: Game_Battler,
  states: StateManager,
): ActionResult {
  const actionType: DamageActionType = 'physical';
  const result = calculateDamage(
    { atk: battler.atk, intF: 0 },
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
