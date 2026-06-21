import { describe, it, expect } from 'vitest';
import { Scene } from '../../src/scenes/Scene';
import { Scene_Event } from '../../src/scenes/Scene_Event';

describe('Scene_Event', () => {
  it('is a Scene and its lifecycle methods run without error', () => {
    const scene = new Scene_Event();
    expect(scene).toBeInstanceOf(Scene);

    scene.start();
    scene.update();
    scene.dispose();
  });
});
