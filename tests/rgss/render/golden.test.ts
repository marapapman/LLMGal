import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Bitmap } from '../../../src/rgss/Bitmap';
import { Sprite } from '../../../src/rgss/Sprite';
import { Viewport } from '../../../src/rgss/Viewport';

const createMockImage = () => {
  const img = {
    x: 0,
    y: 0,
    depth: 0,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    visible: true,
    setPosition: vi.fn((x: number, y: number) => { img.x = x; img.y = y; }),
    setDepth: vi.fn((z: number) => { img.depth = z; }),
    setOrigin: vi.fn(),
    setScale: vi.fn((x: number, y: number) => { img.scaleX = x; img.scaleY = y; }),
    setAngle: vi.fn(),
    setFlipX: vi.fn(),
    setAlpha: vi.fn((a: number) => { img.alpha = a; }),
    setVisible: vi.fn((v: boolean) => { img.visible = v; }),
    setTint: vi.fn(),
    setCrop: vi.fn(),
    destroy: vi.fn(),
  };
  return img;
};

const mockImages: ReturnType<typeof createMockImage>[] = [];

const mockScene = {
  add: {
    image: vi.fn(() => {
      const img = createMockImage();
      mockImages.push(img);
      return img;
    }),
  },
};

describe('gt-mod-rgss-render-4-4 golden render primitives', () => {
  beforeEach(() => {
    mockImages.length = 0;
    vi.clearAllMocks();
  });

  it('fills a 32x32 bitmap with red', () => {
    const bitmap = new Bitmap(32, 32);
    bitmap.fill_rect(0, 0, 32, 32, '#FF0000');
    expect(bitmap.get_pixel(0, 0)).toBe('#FF0000');
    expect(bitmap.get_pixel(16, 16)).toBe('#FF0000');
    expect(bitmap.get_pixel(31, 31)).toBe('#FF0000');
  });

  it('draw_text records a glyph operation', () => {
    const bitmap = new Bitmap(32, 32);
    bitmap.draw_text(0, 0, 32, 16, 'A', { align: 'center' });
    expect(bitmap.textOps.length).toBeGreaterThan(0);
  });

  it('blt copies a region', () => {
    const src = new Bitmap(8, 8);
    src.fill_rect(0, 0, 8, 8, '#0000FF');
    const dst = new Bitmap(16, 16);
    dst.blt(0, 0, 8, 8, src, 0, 0);
    expect(dst.get_pixel(0, 0)).toBe('#0000FF');
    expect(dst.get_pixel(7, 7)).toBe('#0000FF');
  });

  it('higher z sprite renders on top', () => {
    const bitmap = new Bitmap(8, 8);
    const a = new Sprite(mockScene as never, bitmap);
    const b = new Sprite(mockScene as never, bitmap);
    a.z = 100;
    b.z = 50;
    a.applyDepth();
    b.applyDepth();
    expect(mockImages[0].depth).toBe(100);
    expect(mockImages[1].depth).toBe(50);
  });

  it('opacity zero makes sprite invisible', () => {
    const bitmap = new Bitmap(8, 8);
    const sprite = new Sprite(mockScene as never, bitmap);
    sprite.opacity = 0;
    sprite.applyVisibility();
    expect(mockImages[0].alpha).toBe(0);
    expect(mockImages[0].visible).toBe(false);
  });

  it('zoom doubles the rendered size', () => {
    const bitmap = new Bitmap(16, 16);
    const sprite = new Sprite(mockScene as never, bitmap);
    sprite.zoom_x = 2;
    sprite.zoom_y = 2;
    sprite.applyScale();
    expect(mockImages[0].scaleX).toBe(2);
    expect(mockImages[0].scaleY).toBe(2);
  });

  it('viewport clips outside the rectangle', () => {
    const vp = new Viewport(10, 10, 100, 100, 0);
    expect(vp.contains(10, 10)).toBe(true);
    expect(vp.contains(109, 109)).toBe(true);
    expect(vp.contains(110, 10)).toBe(false);
    expect(vp.contains(10, 110)).toBe(false);
  });
});
