import { describe, expect, it, vi } from 'vitest';
import { Audio } from '@rgss/Audio';

function makeMockManager() {
  return {
    add: vi.fn((_key: string, _config?: object) => ({
      play: vi.fn(),
      stop: vi.fn(),
      fadeOut: vi.fn(),
    })),
  };
}

describe('Audio', () => {
  it('plays bgm through the injected sound manager', () => {
    const manager = makeMockManager();
    const audio = new Audio(manager as any);

    audio.bgm_play('Battle', 80, 120);

    expect(manager.add).toHaveBeenCalledOnce();
    expect(manager.add).toHaveBeenCalledWith(
      'Battle',
      expect.objectContaining({ loop: true, volume: 0.8, rate: 1.2 }),
    );
  });

  it('stops the current bgm', () => {
    const manager = makeMockManager();
    const audio = new Audio(manager as any);
    audio.bgm_play('Town1');
    const instance = manager.add.mock.results[0].value;

    audio.bgm_stop();

    expect(instance.stop).toHaveBeenCalledOnce();
  });

  it('fades out the current bgm', () => {
    const manager = makeMockManager();
    const audio = new Audio(manager as any);
    audio.bgm_play('Town1');
    const instance = manager.add.mock.results[0].value;

    audio.bgm_fade(1000);

    expect(instance.fadeOut).toHaveBeenCalledOnce();
    expect(instance.fadeOut).toHaveBeenCalledWith(1000);
  });

  it('plays se through the injected sound manager', () => {
    const manager = makeMockManager();
    const audio = new Audio(manager as any);

    audio.se_play('Cursor', 100, 100);

    expect(manager.add).toHaveBeenCalledWith(
      'Cursor',
      expect.objectContaining({ loop: false, volume: 1, rate: 1 }),
    );
  });
});
