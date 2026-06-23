import { describe, it, expect } from 'vitest';
import { Scene } from '../../src/scenes/Scene';
import { Scene_Scroll } from '../../src/scenes/Scene_Scroll';

describe('Scene_Scroll', () => {
  it('is a Scene and its lifecycle methods run without error', () => {
    const scene = new Scene_Scroll(3);
    expect(scene).toBeInstanceOf(Scene);
    expect(scene.endingId).toBe(3);

    scene.start();
    scene.update();
    scene.dispose();
  });
});
