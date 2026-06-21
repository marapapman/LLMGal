import { describe, expect, it } from 'vitest';
import { Input } from '@rgss/Input';

describe('Input', () => {
  it('reports trigger on the first frame C is pressed and not on the second', () => {
    const input = new Input();

    // Simulate the keydown sequence: ArrowDown twice, Enter twice, ArrowDown once.
    input.injectKeyDown('ArrowDown');
    input.injectKeyDown('ArrowDown');
    input.injectKeyDown('Enter');
    input.injectKeyDown('Enter');
    input.injectKeyDown('ArrowDown');

    input.update();
    expect(input.trigger('C')).toBe(true);
    expect(input.press('C')).toBe(true);
    expect(input.dir4).toBe(2);

    input.update();
    expect(input.trigger('C')).toBe(false);
    expect(input.press('C')).toBe(true);
    expect(input.dir4).toBe(2);
  });

  it('stops reporting press after key release', () => {
    const input = new Input();
    input.injectKeyDown('Enter');
    input.update();
    expect(input.press('C')).toBe(true);

    input.injectKeyUp('Enter');
    input.update();
    expect(input.press('C')).toBe(false);
    expect(input.trigger('C')).toBe(false);
  });

  it('handles the :C symbol variant', () => {
    const input = new Input();
    input.injectKeyDown('Enter');
    input.update();
    expect(input.trigger(':C')).toBe(true);
  });

  it('reports raw key triggers for letter keys without keymap symbol interference', () => {
    const input = new Input();
    input.injectKeyDown('KeyH');
    input.update();
    expect(input.triggerRaw('KeyH')).toBe(true);
    expect(input.pressRaw('KeyH')).toBe(true);
    expect(input.trigger('X')).toBe(false);

    input.update();
    expect(input.triggerRaw('KeyH')).toBe(false);
    expect(input.pressRaw('KeyH')).toBe(true);

    input.injectKeyUp('KeyH');
    input.update();
    expect(input.pressRaw('KeyH')).toBe(false);
  });

  it('reports raw triggers for keys not in keymap', () => {
    const input = new Input();
    input.injectKeyDown('KeyB');
    input.update();
    expect(input.triggerRaw('KeyB')).toBe(true);
  });
});
