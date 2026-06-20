import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Bitmap } from '../../../src/rgss/Bitmap';

describe('Bitmap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('constructs with width and height', () => {
    const bitmap = new Bitmap(32, 32);
    expect(bitmap.width).toBe(32);
    expect(bitmap.height).toBe(32);
    expect(bitmap.disposed).toBe(false);
  });

  it('fill_rect fills the entire bitmap with red', () => {
    const bitmap = new Bitmap(32, 32);
    bitmap.fill_rect(0, 0, 32, 32, '#FF0000');
    expect(bitmap.get_pixel(0, 0)).toBe('#FF0000');
    expect(bitmap.get_pixel(16, 16)).toBe('#FF0000');
    expect(bitmap.get_pixel(31, 31)).toBe('#FF0000');
  });

  it('clear resets all pixels to transparent', () => {
    const bitmap = new Bitmap(32, 32);
    bitmap.fill_rect(0, 0, 32, 32, '#FF0000');
    bitmap.clear();
    expect(bitmap.get_pixel(0, 0)).toBe('#00000000');
  });

  it('set_pixel and get_pixel round-trip', () => {
    const bitmap = new Bitmap(4, 4);
    bitmap.set_pixel(1, 1, '#00FF00');
    expect(bitmap.get_pixel(1, 1)).toBe('#00FF00');
    expect(bitmap.get_pixel(0, 0)).toBe('#00000000');
  });

  it('throws when accessing a disposed bitmap', () => {
    const bitmap = new Bitmap(8, 8);
    bitmap.dispose();
    expect(bitmap.disposed).toBe(true);
    expect(() => bitmap.get_pixel(0, 0)).toThrow();
    expect(() => bitmap.fill_rect(0, 0, 1, 1, '#FFF')).toThrow();
  });

  it('blt copies a region from source bitmap', () => {
    const src = new Bitmap(8, 8);
    src.fill_rect(0, 0, 8, 8, '#0000FF');
    const dst = new Bitmap(16, 16);
    dst.blt(0, 0, 8, 8, src, 0, 0);
    expect(dst.get_pixel(0, 0)).toBe('#0000FF');
    expect(dst.get_pixel(7, 7)).toBe('#0000FF');
    expect(dst.get_pixel(8, 8)).toBe('#00000000');
  });

  it('stretch_blt scales a region from source bitmap', () => {
    const src = new Bitmap(4, 4);
    src.fill_rect(0, 0, 4, 4, '#00FF00');
    const dst = new Bitmap(8, 8);
    dst.stretch_blt(0, 0, 8, 8, src, 0, 0, 4, 4);
    expect(dst.get_pixel(0, 0)).toBe('#00FF00');
    expect(dst.get_pixel(7, 7)).toBe('#00FF00');
  });

  it('gradient_fill_rect fills a horizontal gradient', () => {
    const bitmap = new Bitmap(4, 4);
    bitmap.gradient_fill_rect(0, 0, 4, 4, '#FF0000', '#0000FF', false);
    expect(bitmap.get_pixel(0, 0)).toBe('#FF0000');
    expect(bitmap.get_pixel(3, 0)).toBe('#0000FF');
  });

  it('draw_text stores a text draw operation', () => {
    const bitmap = new Bitmap(32, 32);
    bitmap.draw_text(0, 0, 32, 16, 'Hello', { align: 'left' });
    expect(bitmap.textOps).toHaveLength(1);
    expect(bitmap.textOps[0].text).toBe('Hello');
  });

  it('hue_change rotates hue without crashing', () => {
    const bitmap = new Bitmap(4, 4);
    bitmap.fill_rect(0, 0, 4, 4, '#FF0000');
    expect(() => bitmap.hue_change(90)).not.toThrow();
  });
});
