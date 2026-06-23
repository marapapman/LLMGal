import { describe, expect, it } from 'vitest';
import { Graphics } from '@rgss/Graphics';

describe('Graphics', () => {
  it('increments frame_count on update', () => {
    const g = new Graphics();
    expect(g.frame_count).toBe(0);
    g.update();
    expect(g.frame_count).toBe(1);
    g.update();
    expect(g.frame_count).toBe(2);
  });

  it('can reset frame_count', () => {
    const g = new Graphics();
    g.update();
    g.frame_reset();
    expect(g.frame_count).toBe(0);
  });

  it('tracks the RGSS frame_rate value', () => {
    const g = new Graphics();
    expect(g.frame_rate).toBe(40);
    g.frame_rate = 120;
    expect(g.frame_rate).toBe(120);
    g.frame_rate = 0;
    expect(g.frame_rate).toBe(1);
  });

  it('completes a transition after the requested duration', () => {
    const g = new Graphics();
    g.freeze();
    g.transition(10);
    expect(g.isTransitioning()).toBe(true);

    for (let i = 0; i < 10; i++) {
      g.update();
    }

    expect(g.isTransitioning()).toBe(false);
    expect(g.frame_count).toBe(10);
  });

  it('reports wait completion after the requested frames', () => {
    const g = new Graphics();
    g.wait(3);
    expect(g.wait(3)).toBe(false);
    g.update();
    expect(g.wait(3)).toBe(false);
    g.update();
    expect(g.wait(3)).toBe(false);
    g.update();
    expect(g.wait(3)).toBe(true);
  });

  it('runs fadein and fadeout', () => {
    const g = new Graphics();
    g.fadeout(5);
    for (let i = 0; i < 5; i++) g.update();
    expect(g.fadeLevel).toBe(0);

    g.fadein(5);
    for (let i = 0; i < 5; i++) g.update();
    expect(g.fadeLevel).toBe(1);
  });
});
