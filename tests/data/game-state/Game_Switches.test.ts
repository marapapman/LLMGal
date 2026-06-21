import { describe, expect, it } from 'vitest';
import { Game_Switches } from '../../../src/data/Game_Switches';

describe('Game_Switches', () => {
  it('defaults to 500 false entries', () => {
    const switches = new Game_Switches();

    expect(switches.length).toBe(500);
    expect(switches.get(1)).toBe(false);
    expect(switches.get(500)).toBe(false);
    expect(switches.get(501)).toBe(false);
  });

  it('sets and gets individual switches', () => {
    const switches = new Game_Switches();

    switches.set(1, true);
    expect(switches.get(1)).toBe(true);

    switches.set(1, false);
    expect(switches.get(1)).toBe(false);
  });

  it('ignores writes beyond the fixed range', () => {
    const switches = new Game_Switches();

    switches.set(501, true);
    expect(switches.get(501)).toBe(false);
  });

  it('reports a truthy/falsy value for set switches', () => {
    const switches = new Game_Switches();

    switches.set(10, true);
    expect(switches.isOn(10)).toBe(true);
    expect(switches.isOn(11)).toBe(false);
  });
});
