import { describe, expect, it } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import {
  StateManager,
  STATE_POISON,
  STATE_REGENERATION,
} from '../../../src/systems/battle/states';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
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
});
