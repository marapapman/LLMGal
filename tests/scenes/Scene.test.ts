import { describe, it, expect } from 'vitest';
import { Scene } from '../../src/scenes/Scene';
import { SceneRegistry } from '../../src/scenes/scene-registry';
import { Graphics } from '../../src/rgss/Graphics';
import { Input } from '../../src/rgss/Input';

describe('Scene base class', () => {
  it('calls lifecycle hooks in the correct order when managed by registry', () => {
    const lifecycle: string[] = [];

    class TestScene extends Scene {
      start(): void {
        lifecycle.push('start');
      }
      update(): void {
        lifecycle.push('update');
      }
      dispose(): void {
        lifecycle.push('dispose');
      }
    }

    const registry = new SceneRegistry(new Graphics(), new Input());
    const scene = new TestScene();
    registry.$scene = scene;
    expect(registry.$scene).toBeNull();

    registry.tick();
    expect(lifecycle).toEqual(['start', 'update']);
    expect(registry.$scene).toBe(scene);

    registry.$scene = null;
    registry.tick();
    expect(lifecycle).toEqual(['start', 'update', 'update', 'dispose']);
    expect(registry.$scene).toBeNull();
  });

  it('switches scenes on the next tick after assignment', () => {
    const registry = new SceneRegistry(new Graphics(), new Input());
    const first = new (class extends Scene {
      start() {}
      update() {}
      dispose() {}
    })();
    const second = new (class extends Scene {
      start() {}
      update() {}
      dispose() {}
    })();

    registry.$scene = first;
    registry.tick();
    expect(registry.$scene).toBe(first);

    registry.$scene = second;
    expect(registry.$scene).toBe(first);

    registry.tick();
    expect(registry.$scene).toBe(second);
  });
});

describe('SceneRegistry freeze/transition', () => {
  it('transitions after a scene switch', () => {
    const graphics = new Graphics();
    const registry = new SceneRegistry(graphics, new Input());
    const scene = new (class extends Scene {
      start() {}
      update() {}
      dispose() {}
    })();

    graphics.freeze();
    registry.$scene = scene;
    expect(graphics.isTransitioning()).toBe(false);

    registry.tick();
    expect(graphics.isTransitioning()).toBe(true);
  });
});
