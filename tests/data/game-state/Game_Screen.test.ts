import { describe, expect, it } from 'vitest';
import { Game_Screen } from '../../../src/data/Game_Screen';
import { Game_Temp } from '../../../src/data/Game_Temp';
import { Tone } from '@rgss/Tone';
import { Color } from '@rgss/Color';

describe('Game_Screen', () => {
  it('initializes tone to zero and owns 100 pictures', () => {
    const temp = new Game_Temp();
    const screen = new Game_Screen(temp);

    expect(screen.tone.red).toBe(0);
    expect(screen.tone.green).toBe(0);
    expect(screen.tone.blue).toBe(0);
    expect(screen.tone.gray).toBe(0);
    expect(screen.pictures.length).toBe(101);
    expect(screen.pictures[1]).not.toBeNull();
    expect(screen.pictures[100]).not.toBeNull();
  });

  it('attenuates tone toward the target each update', () => {
    const temp = new Game_Temp();
    const screen = new Game_Screen(temp);
    const target = new Tone(100, 100, 100, 100);

    screen.startToneChange(target, 10);
    expect(screen.tone.red).toBe(0);

    screen.update();
    expect(screen.tone.red).toBe(10);
    expect(screen.toneDuration).toBe(9);

    for (let i = 0; i < 9; i++) {
      screen.update();
    }
    expect(screen.tone.red).toBe(100);
    expect(screen.toneDuration).toBe(0);
  });

  it('sets tone immediately when duration is zero', () => {
    const temp = new Game_Temp();
    const screen = new Game_Screen(temp);
    const target = new Tone(50, 50, 50, 50);

    screen.startToneChange(target, 0);
    expect(screen.tone.red).toBe(50);
  });

  it('fades flash alpha toward zero each update', () => {
    const temp = new Game_Temp();
    const screen = new Game_Screen(temp);
    const flash = new Color(255, 255, 255, 255);

    screen.startFlash(flash, 2);
    screen.update();
    expect(screen.flashColor.alpha).toBe(127);

    screen.update();
    expect(screen.flashColor.alpha).toBe(0);
  });

  it('decrements shake duration each update while keeping shake bounded', () => {
    const temp = new Game_Temp();
    const screen = new Game_Screen(temp);

    screen.startShake(5, 5, 2);
    screen.update();
    expect(screen.shakeDuration).toBe(1);
    expect(Math.abs(screen.shake)).toBeLessThanOrEqual(5 * 2);

    screen.update();
    expect(screen.shakeDuration).toBe(0);
    expect(Math.abs(screen.shake)).toBeLessThanOrEqual(5 * 2);
  });

  it('updates pictures 1-50 on the map and 51-100 in battle', () => {
    const mapTemp = new Game_Temp();
    const battleTemp = new Game_Temp();
    battleTemp.inBattle = true;

    const mapScreen = new Game_Screen(mapTemp);
    const battleScreen = new Game_Screen(battleTemp);

    mapScreen.pictures[1].show('a', 0, 0, 0, 100, 100, 255, 0);
    mapScreen.pictures[51].show('b', 0, 0, 0, 100, 100, 255, 0);
    battleScreen.pictures[1].show('a', 0, 0, 0, 100, 100, 255, 0);
    battleScreen.pictures[51].show('b', 0, 0, 0, 100, 100, 255, 0);

    mapScreen.update();
    battleScreen.update();

    expect(mapScreen.pictures[1].angle).toBe(0);
    expect(mapScreen.pictures[51].angle).toBe(0);
    expect(battleScreen.pictures[1].angle).toBe(0);
    expect(battleScreen.pictures[51].angle).toBe(0);
  });
});
