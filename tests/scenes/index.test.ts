import { describe, it, expect } from 'vitest';
import { Scene, Scene_Title, Scene_Begin, Scene_Create, Scene_Study, Window_Create, SceneRegistry, sceneManager } from '../../src/scenes';

describe('scenes index exports', () => {
  it('exports all scene framework symbols', () => {
    expect(Scene).toBeDefined();
    expect(Scene_Title).toBeDefined();
    expect(Scene_Begin).toBeDefined();
    expect(Scene_Create).toBeDefined();
    expect(Scene_Study).toBeDefined();
    expect(Window_Create).toBeDefined();
    expect(SceneRegistry).toBeDefined();
    expect(sceneManager).toBeDefined();
  });
});
