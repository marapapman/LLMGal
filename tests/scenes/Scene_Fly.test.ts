import { describe, it, expect } from 'vitest';
import { Scene } from '../../src/scenes/Scene';
import { Scene_Fly } from '../../src/scenes/Scene_Fly';

describe('Scene_Fly', () => {
  it('is a Scene and its lifecycle methods run without error', () => {
    const scene = new Scene_Fly();
    expect(scene).toBeInstanceOf(Scene);

    scene.start();
    scene.update();
    scene.dispose();
  });
});
