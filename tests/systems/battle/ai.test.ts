import { describe, expect, it } from 'vitest';
import { Game_Battler } from '../../../src/data/battle/Game_Battler';
import { selectAction } from '../../../src/systems/battle/ai';

class TestBattler extends Game_Battler {
  get name(): string {
    return 'Test';
  }
}

describe('selectAction', () => {
  it('picks the lowest HP target', () => {
    const actor = new TestBattler({ hp: 100, maxhp: 100 });
    const weak = new TestBattler({ hp: 10, maxhp: 100 });
    const strong = new TestBattler({ hp: 80, maxhp: 100 });

    const choice = selectAction(actor, [strong, weak]);

    expect(choice.target).toBe(weak);
  });

  it('returns an attack action by default', () => {
    const actor = new TestBattler({ hp: 100, maxhp: 100 });
    const enemy = new TestBattler({ hp: 50, maxhp: 100 });

    const choice = selectAction(actor, [enemy]);

    expect(choice.action).toBe('attack');
  });
});
