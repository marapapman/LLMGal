import { describe, it, expect } from 'vitest';
import { Game_Actor, type ActorData } from '../../../src/data/Game_Actor';
import { Window_Status } from '../../../src/rgss/window/Window_Status';

describe('Window_Status', () => {
  it('draws actor name, level, hp, sp and params', () => {
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      class_name: 'Warrior',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 80, 15, 8, 10, 12]],
    } as ActorData);

    const win = new Window_Status(0, 0, 640, 480, actor);
    const text = win.contents.textOps.map((op) => op.text).join('\n');

    expect(text).toContain(actor.name);
    expect(text).toContain(String(actor.level));
    expect(text).toContain(String(actor.hp));
    expect(text).toContain(String(actor.sp));
    expect(text).toContain(String(actor.atk));
    expect(text).toContain(String(actor.def));
  });
});
