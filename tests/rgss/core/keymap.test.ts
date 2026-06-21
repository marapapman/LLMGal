import { describe, expect, it } from 'vitest';
import { keymap, rmxpKeys } from '@rgss/keymap';

describe('keymap', () => {
  it('maps Enter to C', () => {
    expect(keymap['Enter']).toBe('C');
  });

  it('maps Escape to B', () => {
    expect(keymap['Escape']).toBe('B');
  });

  it('maps ArrowDown to DOWN', () => {
    expect(keymap['ArrowDown']).toBe('DOWN');
  });

  it('maps Backspace to BACKSPACE', () => {
    expect(keymap['Backspace']).toBe('BACKSPACE');
  });

  it('covers the required RMXP symbols', () => {
    const required = [
      'A', 'B', 'C', 'X', 'Y', 'Z',
      'L', 'R', 'UP', 'DOWN', 'LEFT', 'RIGHT',
      'SHIFT', 'CTRL', 'ALT',
    ];
    for (const sym of required) {
      expect(rmxpKeys).toContain(sym);
    }
  });
});
