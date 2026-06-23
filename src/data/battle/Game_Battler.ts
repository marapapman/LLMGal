export interface BattlerState {
  id: number;
  duration: number;
  hitModifier?: number;
}

export interface BattlerCooldown {
  id: number;
  duration: number;
}

export interface BattlerSnapshot {
  hp: number;
  maxhp: number;
  sp: number;
  maxsp: number;
  atk: number;
  pdef: number;
  mdef: number;
  agi: number;
  states: BattlerState[];
}

export interface BattlerInit {
  hp?: number;
  maxhp?: number;
  sp?: number;
  maxsp?: number;
  atk?: number;
  pdef?: number;
  mdef?: number;
  agi?: number;
}

export abstract class Game_Battler {
  protected _hp = 0;
  protected _sp = 0;
  protected _maxhp = 0;
  protected _maxsp = 0;
  protected _atk = 0;
  protected _pdef = 0;
  protected _mdef = 0;
  protected _agi = 0;
  protected _states: BattlerState[] = [];
  protected _skillCooldowns: BattlerCooldown[] = [];

  constructor(init: BattlerInit = {}) {
    this._maxhp = init.maxhp ?? init.hp ?? 0;
    this._hp = init.hp ?? this._maxhp;
    this._maxsp = init.maxsp ?? init.sp ?? 0;
    this._sp = init.sp ?? this._maxsp;
    this._atk = init.atk ?? 0;
    this._pdef = init.pdef ?? 0;
    this._mdef = init.mdef ?? 0;
    this._agi = init.agi ?? 0;
  }

  abstract get name(): string;

  get hp(): number {
    return this._hp;
  }

  set hp(value: number) {
    this._hp = Math.max(0, Math.min(value, this._maxhp));
  }

  get sp(): number {
    return this._sp;
  }

  set sp(value: number) {
    this._sp = Math.max(0, Math.min(value, this._maxsp));
  }

  get maxhp(): number {
    return this._maxhp;
  }

  get maxsp(): number {
    return this._maxsp;
  }

  get atk(): number {
    return this._atk;
  }

  get pdef(): number {
    return this._pdef;
  }

  get mdef(): number {
    return this._mdef;
  }

  get agi(): number {
    return this._agi;
  }

  get states(): readonly BattlerState[] {
    return this._states;
  }

  get skillCooldowns(): readonly BattlerCooldown[] {
    return this._skillCooldowns;
  }

  get stateHitModifier(): number {
    return this._states.reduce(
      (sum, state) => sum + (state.hitModifier ?? 0),
      0,
    );
  }

  get dead(): boolean {
    return this._hp === 0;
  }

  addState(
    stateId: number,
    turns: number,
    effects: Omit<BattlerState, 'id' | 'duration'> = {},
  ): void {
    const existing = this._states.find((s) => s.id === stateId);
    if (existing) {
      existing.duration = Math.max(existing.duration, turns);
      existing.hitModifier = effects.hitModifier ?? existing.hitModifier;
    } else {
      this._states.push({ id: stateId, duration: turns, ...effects });
    }
  }

  removeState(stateId: number): void {
    this._states = this._states.filter((s) => s.id !== stateId);
  }

  hasState(stateId: number): boolean {
    return this._states.some((s) => s.id === stateId);
  }

  setSkillCooldown(skillId: number, turns: number): void {
    const id = Math.floor(skillId);
    const duration = Math.floor(turns);
    if (!Number.isFinite(id) || !Number.isFinite(duration) || id <= 0 || duration <= 0) {
      return;
    }
    const existing = this._skillCooldowns.find((cooldown) => cooldown.id === id);
    if (existing) {
      existing.duration = Math.max(existing.duration, duration);
    } else {
      this._skillCooldowns.push({ id, duration });
    }
  }

  removeSkillCooldown(skillId: number): void {
    this._skillCooldowns = this._skillCooldowns.filter(
      (cooldown) => cooldown.id !== skillId,
    );
  }

  hasSkillCooldown(skillId: number): boolean {
    return this._skillCooldowns.some((cooldown) => cooldown.id === skillId);
  }

  updateSkillCooldowns(): number[] {
    const removed: number[] = [];
    this._skillCooldowns = this._skillCooldowns.filter((cooldown) => {
      cooldown.duration -= 1;
      if (cooldown.duration <= 0) {
        removed.push(cooldown.id);
        return false;
      }
      return true;
    });
    return removed;
  }

  updateStates(): number[] {
    const removed: number[] = [];
    this._states = this._states.filter((s) => {
      s.duration -= 1;
      if (s.duration <= 0) {
        removed.push(s.id);
        return false;
      }
      return true;
    });
    return removed;
  }

  applyPoisonDamage(): number {
    if (!this.hasState(2)) {
      return 0;
    }
    const damage = Math.max(1, Math.floor(this._maxhp * 0.1));
    this.hp -= damage;
    return damage;
  }

  snapshot(): BattlerSnapshot {
    return {
      hp: this._hp,
      maxhp: this._maxhp,
      sp: this._sp,
      maxsp: this._maxsp,
      atk: this._atk,
      pdef: this._pdef,
      mdef: this._mdef,
      agi: this._agi,
      states: this._states.map((s) => ({ ...s })),
    };
  }
}
