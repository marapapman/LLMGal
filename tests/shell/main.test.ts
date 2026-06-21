import { describe, it, expect, vi, beforeAll } from 'vitest';

const { gameMock } = vi.hoisted(() => ({ gameMock: vi.fn() }));

vi.mock('phaser', () => ({
  default: {
    AUTO: 0,
    Scale: { FIT: 'FIT' },
    Game: gameMock,
    Scene: class FakeScene {},
  },
}));

import { createGameConfig, startGame } from '../../src/shell/main';
import { BootScene } from '../../src/shell/BootScene';

describe('main', () => {
  beforeAll(() => {
    vi.clearAllMocks();
  });

  it('createGameConfig returns 640x480 FIT config with BootScene', () => {
    const config = createGameConfig();

    expect(config.type).toBe(0);
    expect(config.width).toBe(640);
    expect(config.height).toBe(480);
    expect(config.parent).toBe('game');
    expect(config.scale).toEqual({ mode: 'FIT' });
    expect(config.scene).toEqual([BootScene]);
  });

  it('startGame creates a Phaser.Game with the config', () => {
    gameMock.mockClear();

    startGame();

    expect(gameMock).toHaveBeenCalledTimes(1);
    expect(gameMock).toHaveBeenCalledWith(createGameConfig());
  });
});
