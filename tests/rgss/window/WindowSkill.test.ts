import { describe, it, expect } from 'vitest';
import { Game_Actor, type ActorData } from '../../../src/data/Game_Actor';
import { Window_Skill } from '../../../src/rgss/window/Window_Skill';
import kungfuJson from '../../../public/data/GmudKungfu.json';

describe('Window_Skill', () => {
  it('shows learned kungfu entries with level and study points', () => {
    const data = kungfuJson[12] as NonNullable<typeof kungfuJson[12]>;
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 100, 10, 5, 5, 5]],
    } as ActorData);
    actor.learnKungfu(12, 3, 4);

    const win = new Window_Skill(0, 0, 640, 480, actor);

    expect(win.entries.length).toBe(1);
    expect(win.entries[0]?.name).toBe(data.name);
    expect(win.entries[0]?.level).toBe(3);
    expect(win.entries[0]?.points).toBe(4);
  });

  it('filters entries by kungfu category', () => {
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 100, 10, 5, 5, 5]],
    } as ActorData);
    actor.learnKungfu(12, 3, 4);
    actor.learnKungfu(15, 2, 1);

    const win = new Window_Skill(0, 0, 640, 480, actor);
    expect(win.entries.map((entry) => entry.id)).toEqual([12]);

    win.setKungfuType(2);
    expect(win.entries.map((entry) => entry.id)).toEqual([15]);
  });

  it('updates selected kungfu help data via callback', () => {
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 100, 10, 5, 5, 5]],
    } as ActorData);
    actor.learnKungfu(12, 3, 4);

    let selectedName = '';
    const win = new Window_Skill(0, 0, 640, 480, actor, (entry) => {
      selectedName = entry?.name ?? '';
    });

    expect(win.selectedSkill).not.toBeNull();
    expect(selectedName).not.toBe('');
  });
});
