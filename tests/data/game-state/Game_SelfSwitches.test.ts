import { describe, expect, it } from 'vitest';
import { Game_SelfSwitches } from '../../../src/data/Game_SelfSwitches';

describe('Game_SelfSwitches', () => {
  it('returns false for unknown keys', () => {
    const selfSwitches = new Game_SelfSwitches();

    expect(selfSwitches.get('1_2_A')).toBe(false);
  });

  it('sets and gets keyed switches using the mapId_eventId_key format', () => {
    const selfSwitches = new Game_SelfSwitches();

    selfSwitches.set('1_2_A', true);
    expect(selfSwitches.get('1_2_A')).toBe(true);

    selfSwitches.set('1_2_A', false);
    expect(selfSwitches.get('1_2_A')).toBe(false);
  });

  it('keeps different event keys independent', () => {
    const selfSwitches = new Game_SelfSwitches();

    selfSwitches.set('1_2_A', true);
    selfSwitches.set('5_8_B', true);
    expect(selfSwitches.get('1_2_A')).toBe(true);
    expect(selfSwitches.get('5_8_B')).toBe(true);
    expect(selfSwitches.get('1_2_B')).toBe(false);
  });
});
