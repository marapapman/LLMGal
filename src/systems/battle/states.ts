import type { Game_Battler } from '../../data/battle/Game_Battler';

export const STATE_POISON = 2;
export const STATE_PARALYSIS = 3;
export const STATE_CONFUSION = 4;
export const STATE_GUARD = 5;
export const STATE_COUNTER = 6;
export const STATE_REGENERATION = 7;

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
    return this._battler.updateStates();
  }

  isParalyzed(): boolean {
    return this._battler.hasState(STATE_PARALYSIS) && Math.random() < 0.5;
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

  applyRegeneration(): number {
    if (!this._battler.hasState(STATE_REGENERATION)) {
      return 0;
    }
    const amount = Math.max(1, Math.floor(this._battler.maxhp * 0.05));
    this._battler.hp += amount;
    return amount;
  }
}
