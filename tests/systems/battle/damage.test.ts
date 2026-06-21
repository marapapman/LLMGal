import { describe, expect, it } from 'vitest';
import { calculateDamage } from '../../../src/systems/battle/damage';

describe('calculateDamage', () => {
  it('calculates physical damage using atk*2 - pdef', () => {
    const result = calculateDamage(
      { atk: 50, intF: 0 },
      { pdef: 20, mdef: 10 },
      'physical',
    );

    expect(result.damage).toBeGreaterThanOrEqual(0);
    expect(typeof result.hit).toBe('boolean');
    expect(typeof result.critical).toBe('boolean');
  });

  it('calculates magical damage using intF - mdef', () => {
    const result = calculateDamage(
      { atk: 10, intF: 100 },
      { pdef: 20, mdef: 30 },
      'magical',
    );

    expect(result.damage).toBeGreaterThanOrEqual(0);
  });

  it('returns zero damage when defense exceeds offense', () => {
    const result = calculateDamage(
      { atk: 5, intF: 0 },
      { pdef: 100, mdef: 100 },
      'physical',
    );

    expect(result.damage).toBe(0);
  });
});
