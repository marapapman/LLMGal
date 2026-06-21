import { describe, expect, it } from 'vitest';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';
import skillsJson from '../../../public/data/Skills.json';

describe('RPG_Skill', () => {
  it('loads skill 1 from real Skills.json', () => {
    const data = skillsJson[1] as NonNullable<typeof skillsJson[1]>;
    const skill = new RPG_Skill(data);

    expect(skill.id).toBe(data.id);
    expect(skill.name).toBe(data.name);
    expect(skill.spCost).toBe(data.sp_cost);
    expect(skill.atkF).toBe(data.atk_f);
    expect(skill.intF).toBe(data.int_f);
    expect(skill.hitRating).toBe(data.hit);
    expect(skill.occasion).toBe(data.occasion);
  });

  it('handles null slot safely', () => {
    const skill = new RPG_Skill({});

    expect(skill.id).toBe(0);
    expect(skill.name).toBe('');
    expect(skill.spCost).toBe(0);
    expect(skill.hitRating).toBe(100);
  });
});
