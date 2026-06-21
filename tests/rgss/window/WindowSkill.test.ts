import { describe, it, expect } from 'vitest';
import { Game_Actor, type ActorData } from '../../../src/data/Game_Actor';
import { Window_Skill } from '../../../src/rgss/window/Window_Skill';
import skillsJson from '../../../public/data/Skills.json';

describe('Window_Skill', () => {
  it('shows learned actor skills with SP cost', () => {
    const data = skillsJson[1] as NonNullable<typeof skillsJson[1]>;
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 100, 10, 5, 5, 5]],
      skills: [1],
    } as ActorData);

    const win = new Window_Skill(0, 0, 640, 480, actor);

    expect(win.entries.length).toBe(1);
    expect(win.entries[0]?.name).toBe(data.name);
    expect(win.entries[0]?.spCost).toBe(data.sp_cost);
  });

  it('updates selected skill description via callback', () => {
    const actor = new Game_Actor({
      id: 1,
      name: 'Hero',
      parameters: [[0, 0, 0, 0, 0, 0], [100, 100, 10, 5, 5, 5]],
      skills: [1],
    } as ActorData);

    let selectedName = '';
    const win = new Window_Skill(0, 0, 640, 480, actor, (entry) => {
      selectedName = entry?.name ?? '';
    });

    expect(win.selectedSkill).not.toBeNull();
    expect(selectedName).not.toBe('');
  });
});
