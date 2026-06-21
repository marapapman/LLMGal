import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { Bitmap, isRealPhaserScene } from '../../../src/rgss/Bitmap';
import { Sprite } from '../../../src/rgss/Sprite';
import { WindowBase } from '../../../src/rgss/window/WindowBase';

interface FakeImage {
  x: number;
  y: number;
  depth: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  visible: boolean;
  textureKey?: string;
  setPosition: Mock;
  setDepth: Mock;
  setOrigin: Mock;
  setScale: Mock;
  setAngle: Mock;
  setFlipX: Mock;
  setAlpha: Mock;
  setVisible: Mock;
  setTint: Mock;
  destroy: Mock;
}

function createFakeImage(): FakeImage {
  const img: FakeImage = {
    x: 0,
    y: 0,
    depth: 0,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    visible: true,
    setPosition: vi.fn((x: number, y: number) => {
      img.x = x;
      img.y = y;
    }),
    setDepth: vi.fn((z: number) => {
      img.depth = z;
    }),
    setOrigin: vi.fn(),
    setScale: vi.fn((x: number, y: number) => {
      img.scaleX = x;
      img.scaleY = y;
    }),
    setAngle: vi.fn(),
    setFlipX: vi.fn(),
    setAlpha: vi.fn((a: number) => {
      img.alpha = a;
    }),
    setVisible: vi.fn((v: boolean) => {
      img.visible = v;
    }),
    setTint: vi.fn(),
    destroy: vi.fn(),
  };
  return img;
}

function createMockTexture(_key: string, width: number, height: number) {
  return {
    key: _key,
    getSourceImage: () => ({ width, height }),
  };
}

function createRealScene(_key = 'Title') {
  const image = createFakeImage();
  const scene = {
    sys: { textures: { get: vi.fn((k: string) => createMockTexture(k, 640, 480)) } },
    textures: { get: vi.fn((k: string) => createMockTexture(k, 640, 480)) },
    add: {
      image: vi.fn((_x: number, _y: number, textureKey?: string) => {
        image.textureKey = textureKey;
        return image;
      }),
      container: vi.fn((_x: number, _y: number) => ({ add: vi.fn(), removeAll: vi.fn(), destroy: vi.fn() })),
      graphics: vi.fn(() => ({ fillStyle: vi.fn(), fillRect: vi.fn(), clear: vi.fn(), destroy: vi.fn() })),
      text: vi.fn((_x: number, _y: number, _content: string, _style?: unknown) => ({ destroy: vi.fn() })),
    },
  };
  return { scene, image };
}

function createMockScene() {
  const image = createFakeImage();
  const scene = {
    add: {
      image: vi.fn(() => image),
    },
  };
  return { scene, image };
}

describe('isRealPhaserScene', () => {
  it('returns true for scene with add.image and sys', () => {
    const { scene } = createRealScene();
    expect(isRealPhaserScene(scene)).toBe(true);
  });

  it('returns false for mock scene without sys', () => {
    const { scene } = createMockScene();
    expect(isRealPhaserScene(scene)).toBe(false);
  });

  it('returns false for null, undefined, and non-objects', () => {
    expect(isRealPhaserScene(null)).toBe(false);
    expect(isRealPhaserScene(undefined)).toBe(false);
    expect(isRealPhaserScene(123)).toBe(false);
    expect(isRealPhaserScene('scene')).toBe(false);
  });
});

describe('Bitmap real scene bridge', () => {
  it('records textureKey and reads dimensions from real scene textures', () => {
    const { scene } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    expect(bitmap.textureKey).toBe('Title');
    expect(bitmap.width).toBe(640);
    expect(bitmap.height).toBe(480);
  });

  it('does not record textureKey for pixel-only constructor', () => {
    const bitmap = new Bitmap(32, 32);
    expect(bitmap.textureKey).toBeUndefined();
    expect(bitmap.width).toBe(32);
    expect(bitmap.height).toBe(32);
  });
});

describe('Sprite real scene bridge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates Phaser image with bitmap textureKey for real scene', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    new Sprite(scene, bitmap);
    expect(scene.add.image).toHaveBeenCalledWith(0, 0, 'Title');
    expect(image.textureKey).toBe('Title');
  });

  it('keeps mock scene behavior when no sys', () => {
    const { scene, image } = createMockScene();
    const bitmap = new Bitmap(16, 16);
    new Sprite(scene, bitmap);
    expect(scene.add.image).toHaveBeenCalledWith(0, 0);
    expect(image.textureKey).toBeUndefined();
  });

  it('syncs x/y to image position', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    const sprite = new Sprite(scene, bitmap);
    sprite.x = 100;
    sprite.y = 200;
    expect(image.setPosition).toHaveBeenCalledWith(100, 200);
    expect(image.x).toBe(100);
    expect(image.y).toBe(200);
  });

  it('syncs z to image depth', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    const sprite = new Sprite(scene, bitmap);
    sprite.z = 10;
    expect(image.setDepth).toHaveBeenCalledWith(10);
    expect(image.depth).toBe(10);
  });

  it('syncs opacity to alpha and visibility', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    const sprite = new Sprite(scene, bitmap);
    sprite.opacity = 128;
    expect(image.setAlpha).toHaveBeenCalledWith(128 / 255);
    sprite.opacity = 0;
    expect(image.setVisible).toHaveBeenLastCalledWith(false);
  });

  it('syncs zoom_x/zoom_y to image scale', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    const sprite = new Sprite(scene, bitmap);
    sprite.zoom_x = 2;
    sprite.zoom_y = 3;
    expect(image.setScale).toHaveBeenCalledWith(2, 3);
    expect(image.scaleX).toBe(2);
    expect(image.scaleY).toBe(3);
  });

  it('syncs visible to image visibility', () => {
    const { scene, image } = createRealScene('Title');
    const bitmap = new Bitmap('Title', scene);
    const sprite = new Sprite(scene, bitmap);
    sprite.visible = false;
    expect(image.setVisible).toHaveBeenCalledWith(false);
    expect(image.visible).toBe(false);
  });
});

describe('WindowBase real scene bridge', () => {
  it('bindScene creates a container for real scene', () => {
    const { scene } = createRealScene();
    const win = new WindowBase(10, 20, 200, 100);
    win.bindScene(scene);
    expect(scene.add.container).toHaveBeenCalledWith(10, 20);
  });

  it('bindScene does nothing for mock scene', () => {
    const { scene } = createMockScene();
    const win = new WindowBase(10, 20, 200, 100);
    win.bindScene(scene);
    expect(scene.add.image).not.toHaveBeenCalled();
  });
});
