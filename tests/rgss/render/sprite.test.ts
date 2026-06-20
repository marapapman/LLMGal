import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Sprite } from '../../../src/rgss/Sprite';
import { Bitmap } from '../../../src/rgss/Bitmap';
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
  children: {
    list: [] as unknown[],
  },
};

describe('Sprite', () => {
  beforeEach(() => {
    mockImages.length = 0;
    vi.clearAllMocks();
  });

  it('binds a Bitmap and sets transform properties', () => {
    const bitmap = new Bitmap(16, 16);
    const sprite = new Sprite(mockScene as never, bitmap);
    sprite.x = 100;
    sprite.y = 200;
    sprite.z = 10;
    sprite.ox = 8;
    sprite.oy = 8;
    sprite.zoom_x = 2;
    sprite.zoom_y = 3;
    sprite.angle = 45;
    sprite.opacity = 200;

    expect(sprite.bitmap).toBe(bitmap);
    expect(sprite.x).toBe(100);
    expect(sprite.y).toBe(200);
    expect(sprite.z).toBe(10);
    expect(sprite.zoom_x).toBe(2);
    expect(sprite.zoom_y).toBe(3);
    expect(sprite.angle).toBe(45);
    expect(sprite.opacity).toBe(200);
  });

  it('higher z renders on top by depth ordering', () => {
    const bitmap = new Bitmap(8, 8);
    const spriteA = new Sprite(mockScene as never, bitmap);
    const spriteB = new Sprite(mockScene as never, bitmap);
    spriteA.z = 100;
    spriteB.z = 50;
    spriteA.applyDepth();
    spriteB.applyDepth();
    expect(mockImages[0].depth).toBe(100);
    expect(mockImages[1].depth).toBe(50);
  });

  it('opacity zero makes the sprite invisible', () => {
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

  it('mirror flips the image horizontally', () => {
    const bitmap = new Bitmap(8, 8);
    const sprite = new Sprite(mockScene as never, bitmap);
    sprite.mirror = true;
    sprite.applyMirror();
    expect(mockImages[0].setFlipX).toHaveBeenCalledWith(true);
  });

  it('can be attached to a Viewport', () => {
    const bitmap = new Bitmap(8, 8);
    const vp = new Viewport(0, 0, 100, 100, 0);
    const sprite = new Sprite(mockScene as never, bitmap, vp);
    expect(sprite.viewport).toBe(vp);
  });

  it('flash stores flash duration and color', () => {
    const bitmap = new Bitmap(8, 8);
    const sprite = new Sprite(mockScene as never, bitmap);
    sprite.flash('#FF0000', 20);
    expect(sprite.flashDuration).toBe(20);
    expect(sprite.flashColor).toBe('#FF0000');
  });
});
