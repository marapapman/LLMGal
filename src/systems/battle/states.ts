import type { Game_Battler } from '../../data/battle/Game_Battler';
import type { KungfuProgress } from '../../data/Game_Actor';
import type { RPG_Skill } from '../../data/rpg/RPG_Skill';
import gmudKungfuJson from '../../../public/data/GmudKungfu.json';
import gmudSystemJson from '../../../public/data/GmudSystem.json';

export const STATE_BUSY = 0;
export const STATE_MAGIC_HIT_DOWN = -1;
export const STATE_MAGIC_BURN = -2;
export const STATE_POISON = 2;
export const STATE_PARALYSIS = 3;
export const STATE_CONFUSION = 4;
export const STATE_GUARD = 5;
export const STATE_COUNTER = 6;
export const STATE_REGENERATION = 7;

export interface MagicStateResult {
  applied: boolean;
  stateId: number;
  turns: number;
  hitModifier: number;
}

interface KungfuData {
  type?: unknown;
}

interface SystemData {
  falv_factor?: unknown;
}

const BASIC_MAGIC_KUNGFU_ID = 8;
const SPECIAL_KUNGFU_ID_MIN = 12;
const GMUD_KUNGFU = gmudKungfuJson as readonly (KungfuData | null)[];
const GMUD_SYSTEM = gmudSystemJson as SystemData;
const FALV_FACTOR = Array.isArray(GMUD_SYSTEM.falv_factor)
  ? GMUD_SYSTEM.falv_factor.map((entry) => normalizedNumber(entry))
  : [];
const MAGIC_STATE_ON_FAILED_SKILLS = new Set([29, 31, 33]);
const EMPTY_MAGIC_STATE_RESULT: MagicStateResult = {
  applied: false,
  stateId: 0,
  turns: 0,
  hitModifier: 0,
};

export class StateManager {
  private readonly _battler: Game_Battler;

  constructor(battler: Game_Battler) {
    this._battler = battler;
  }

  add(stateId: number, turns: number): void {
    this._battler.addState(stateId, turns);
  }

  remove(stateId: number): void {
    this._battler.removeState(stateId);
  }

  update(): number[] {
    const removed = this._battler.updateStates();
    this._battler.updateSkillCooldowns();
    return removed;
  }

  isParalyzed(): boolean {
    return this._battler.hasState(STATE_PARALYSIS) && Math.random() < 0.5;
  }

  isBusy(): boolean {
    return this._battler.hasState(STATE_BUSY);
  }

  isConfused(): boolean {
    return this._battler.hasState(STATE_CONFUSION);
  }

  isGuarding(): boolean {
    return this._battler.hasState(STATE_GUARD);
  }

  canCounter(): boolean {
    return this._battler.hasState(STATE_COUNTER);
  }

  applyPoison(): number {
    return this._battler.applyPoisonDamage();
  }

  applyMagicBurn(source?: Game_Battler): number {
    if (!this._battler.hasState(STATE_MAGIC_BURN)) {
      return 0;
    }
    const sourceMp = Math.max(0, numberProperty(source, 'mp') ?? 0);
    const fp = Math.max(1, this._battler.sp);
    const damage = Math.max(0, sourceMp - Math.floor(Math.random() * fp));
    this._battler.hp -= damage;
    return damage;
  }

  applyRegeneration(): number {
    if (!this._battler.hasState(STATE_REGENERATION)) {
      return 0;
    }
    const amount = Math.max(1, Math.floor(this._battler.maxhp * 0.05));
    this._battler.hp += amount;
    return amount;
  }
}

export function applyMagicStateFromSkill(
  caster: Game_Battler,
  target: Game_Battler,
  skill: RPG_Skill,
  skillHit: boolean,
  random: () => number = Math.random,
): MagicStateResult {
  if (!skillHit && !MAGIC_STATE_ON_FAILED_SKILLS.has(skill.id)) {
    return EMPTY_MAGIC_STATE_RESULT;
  }
  const buffType = magicDataNumber(skill, 6);
  if (buffType <= 0) {
    return EMPTY_MAGIC_STATE_RESULT;
  }
  return applyMagicState(
    caster,
    target,
    buffType,
    magicDataNumber(skill, 7),
    magicDataNumber(skill, 8),
    magicDataNumber(skill, 9),
    random,
  );
}

export function applyMagicState(
  caster: Game_Battler,
  target: Game_Battler,
  type: number,
  buffHit: number,
  buffEff: number,
  buffTurns: number,
  random: () => number = Math.random,
): MagicStateResult {
  const probability = magicStateProbability(caster, buffHit, buffEff);
  if (probability <= 0 || random() * 100 >= probability) {
    return EMPTY_MAGIC_STATE_RESULT;
  }

  const magicLevel = equippedMagicKungfuRawLevel(caster);
  const safeTurns = Math.max(1, Math.floor(buffTurns));
  switch (Math.floor(type)) {
    case 1: {
      const turns = buffHit === 0 ? 1 : Math.max(1, Math.floor(magicLevel / 20));
      const hitModifier = -Math.floor(magicLevel / safeTurns);
      target.addState(STATE_MAGIC_HIT_DOWN, turns, { hitModifier });
      return { applied: true, stateId: STATE_MAGIC_HIT_DOWN, turns, hitModifier };
    }
    case 2: {
      const turns = Math.floor(
        (Math.floor(random() * Math.max(1, magicLevel)) + magicLevel) / 3 / 2,
      ) + 1;
      target.addState(STATE_MAGIC_BURN, turns);
      return {
        applied: true,
        stateId: STATE_MAGIC_BURN,
        turns,
        hitModifier: 0,
      };
    }
    case 3: {
      const turnRange = Math.max(1, Math.floor(magicLevel / safeTurns));
      const turns = Math.floor(random() * turnRange) + 1;
      target.addState(STATE_BUSY, turns);
      return { applied: true, stateId: STATE_BUSY, turns, hitModifier: 0 };
    }
    default:
      return EMPTY_MAGIC_STATE_RESULT;
  }
}

function magicStateProbability(
  caster: Game_Battler,
  buffHit: number,
  buffEff: number,
): number {
  if (buffHit === 0) {
    return 100;
  }
  const magicLevel = equippedMagicKungfuRawLevel(caster);
  const factor = FALV_FACTOR[
    Math.max(0, Math.min(Math.floor(magicLevel / 10), FALV_FACTOR.length - 1))
  ] ?? 0;
  return Math.max(0, Math.min(100, factor - buffEff));
}

function equippedMagicKungfuRawLevel(battler: Game_Battler): number {
  const list = (battler as unknown as { kungfuList?: unknown }).kungfuList;
  if (!Array.isArray(list)) {
    return 0;
  }
  const entry = (list as readonly KungfuProgress[]).find(
    (item) =>
      item.equipped &&
      item.id >= SPECIAL_KUNGFU_ID_MIN &&
      kungfuTypeForId(item.id) === BASIC_MAGIC_KUNGFU_ID,
  );
  return Math.max(0, Math.floor(entry?.level ?? 0));
}

function kungfuTypeForId(kungfuId: number): number {
  const type = Number(GMUD_KUNGFU[kungfuId]?.type);
  return Number.isFinite(type) ? Math.floor(type) : 0;
}

function magicDataNumber(skill: RPG_Skill, index: number): number {
  return normalizedNumber(skill.magicData[index]);
}

function normalizedNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? Math.floor(number) : 0;
}

function numberProperty(
  battler: Game_Battler | undefined,
  key: string,
): number | null {
  if (battler == null) {
    return null;
  }
  const value = (battler as unknown as Record<string, unknown>)[key];
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
