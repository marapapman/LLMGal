import { describe, expect, it } from 'vitest';
import { Game_Picture } from '../../../src/data/Game_Picture';
import { Tone } from '@rgss/Tone';

describe('Game_Picture', () => {
  it('initializes with empty name and default transform values', () => {
    const picture = new Game_Picture(1);

    expect(picture.number).toBe(1);
    expect(picture.name).toBe('');
    expect(picture.x).toBe(0);
    expect(picture.y).toBe(0);
    expect(picture.zoomX).toBe(100);
    expect(picture.zoomY).toBe(100);
    expect(picture.opacity).toBe(255);
    expect(picture.angle).toBe(0);
  });

  it('shows a picture and resets its targets', () => {
    const picture = new Game_Picture(2);

    picture.show('test', 1, 10, 20, 200, 200, 128, 0);
    expect(picture.name).toBe('test');
    expect(picture.origin).toBe(1);
    expect(picture.x).toBe(10);
    expect(picture.y).toBe(20);
    expect(picture.zoomX).toBe(200);
    expect(picture.zoomY).toBe(200);
    expect(picture.opacity).toBe(128);
    expect(picture.blendType).toBe(0);
  });

  it('moves a picture toward the target over the duration', () => {
    const picture = new Game_Picture(3);

    picture.show('test', 0, 0, 0, 100, 100, 255, 0);
    picture.move(2, 0, 20, 0, 100, 100, 255, 0);

    picture.update();
    expect(picture.x).toBe(10);

    picture.update();
    expect(picture.x).toBe(20);
  });

  it('rotates the picture each update', () => {
    const picture = new Game_Picture(4);

    picture.show('test', 0, 0, 0, 100, 100, 255, 0);
    picture.rotate(10);
    picture.update();
    expect(picture.angle).toBe(5);

    picture.rotate(-20);
    picture.update();
    expect(picture.angle).toBe(355);
  });

  it('erases a picture by clearing its name', () => {
    const picture = new Game_Picture(5);

    picture.show('test', 0, 0, 0, 100, 100, 255, 0);
    picture.erase();
    expect(picture.name).toBe('');
  });

  it('attenuates tone toward the target each update', () => {
    const picture = new Game_Picture(6);
    const target = new Tone(100, 100, 100, 100);

    picture.show('test', 0, 0, 0, 100, 100, 255, 0);
    picture.startToneChange(target, 10);

    picture.update();
    expect(picture.tone.red).toBe(10);

    for (let i = 0; i < 9; i++) {
      picture.update();
    }
    expect(picture.tone.red).toBe(100);
  });
});
