import { describe, expect, it } from 'vitest';
import { Game_System } from '../../../src/data/Game_System';

describe('Game_System', () => {
  it('memorizes and restores the playing bgm', () => {
    const system = new Game_System();
    const bgm = { name: 'Theme1', volume: 100, pitch: 100 };
    const otherBgm = { name: 'Theme2', volume: 80, pitch: 100 };

    system.bgmPlay(bgm);
    system.bgmMemorize();
    system.bgmPlay(otherBgm);
    expect(system.playingBgm).toBe(otherBgm);

    system.bgmRestore();
    expect(system.playingBgm).toBe(bgm);
  });

  it('records the last played sound effect and restores it', () => {
    const system = new Game_System();
    const se = { name: 'Buzzer', volume: 80, pitch: 90 };

    system.sePlay(se);

    expect(system.lastSe).toEqual(se);

    const restored = new Game_System();
    restored.restore(system.toJSON());

    expect(restored.lastSe).toEqual(se);
  });

  it('clears the last sound effect for empty sound data', () => {
    const system = new Game_System();

    system.sePlay({ name: 'Buzzer', volume: 80, pitch: 90 });
    system.sePlay({ name: '', volume: 100, pitch: 100 });

    expect(system.lastSe).toBeNull();

    system.sePlay({ name: 'Cancel', volume: 100, pitch: 100 });
    system.sePlay(null);

    expect(system.lastSe).toBeNull();
  });

  it('reports timer as working immediately after start and false after it reaches zero', () => {
    const system = new Game_System();

    system.startTimer(3);
    expect(system.isTimerWorking()).toBe(true);

    system.update();
    expect(system.isTimerWorking()).toBe(true);

    system.update();
    system.update();
    expect(system.isTimerWorking()).toBe(false);
    expect(system.timer).toBe(0);
  });

  it('does not decrement the timer when it is stopped', () => {
    const system = new Game_System();

    system.startTimer(5);
    system.timerWorking = false;
    system.update();
    expect(system.timer).toBe(5);
  });

  it('increments frame count on each update', () => {
    const system = new Game_System();

    expect(system.frameCount).toBe(0);
    system.update();
    expect(system.frameCount).toBe(1);
    system.update();
    expect(system.frameCount).toBe(2);
  });
});
