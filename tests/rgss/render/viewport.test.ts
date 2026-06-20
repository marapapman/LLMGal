import { describe, it, expect } from 'vitest';
import { Viewport } from '../../../src/rgss/Viewport';

describe('Viewport', () => {
  it('stores rect and z', () => {
    const vp = new Viewport(10, 20, 300, 200, 5);
    expect(vp.x).toBe(10);
    expect(vp.y).toBe(20);
    expect(vp.width).toBe(300);
    expect(vp.height).toBe(200);
    expect(vp.z).toBe(5);
  });

  it('clips content outside the rectangle', () => {
    const vp = new Viewport(0, 0, 100, 100, 0);
    expect(vp.contains(50, 50)).toBe(true);
    expect(vp.contains(-1, 50)).toBe(false);
    expect(vp.contains(50, 100)).toBe(false);
    expect(vp.contains(100, 100)).toBe(false);
  });

  it('tracks tone and flash state', () => {
    const vp = new Viewport(0, 0, 100, 100, 0);
    expect(vp.tone).toEqual({ r: 0, g: 0, b: 0, gray: 0 });
    vp.tone = { r: 10, g: -10, b: 5, gray: 0 };
    expect(vp.tone.r).toBe(10);
    expect(vp.tone.g).toBe(-10);
    vp.flash('#FFFFFF', 30);
    expect(vp.flashDuration).toBe(30);
    expect(vp.flashColor).toBe('#FFFFFF');
  });
});
