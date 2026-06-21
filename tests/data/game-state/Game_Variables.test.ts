import { describe, expect, it } from 'vitest';
import { Game_Variables } from '../../../src/data/Game_Variables';

describe('Game_Variables', () => {
  it('defaults to 500 zero entries', () => {
    const variables = new Game_Variables();

    expect(variables.length).toBe(500);
    expect(variables.get(1)).toBe(0);
    expect(variables.get(500)).toBe(0);
    expect(variables.get(501)).toBe(0);
  });

  it('supports direct assignment', () => {
    const variables = new Game_Variables();

    variables.set(1, 42);
    expect(variables.get(1)).toBe(42);
  });

  it('supports add-assignment (+=)', () => {
    const variables = new Game_Variables();

    variables.set(2, 10);
    variables.add(2, 5);
    expect(variables.get(2)).toBe(15);
  });

  it('supports subtract-assignment (-=)', () => {
    const variables = new Game_Variables();

    variables.set(3, 20);
    variables.sub(3, 7);
    expect(variables.get(3)).toBe(13);
  });

  it('supports multiply-assignment (*=)', () => {
    const variables = new Game_Variables();

    variables.set(4, 3);
    variables.mul(4, 4);
    expect(variables.get(4)).toBe(12);
  });

  it('ignores writes beyond the fixed range', () => {
    const variables = new Game_Variables();

    variables.set(501, 99);
    expect(variables.get(501)).toBe(0);
  });
});
