import { describe, expect, it } from 'vitest';
import { RPG_Skill } from '../../../src/data/rpg/RPG_Skill';
import skillsJson from '../../../public/data/Skills.json';
import gmudSkillsJson from '../../../public/data/GmudSkill.json';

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

  it('loads GMUD special move fields from GmudSkill.json', () => {
    const data = gmudSkillsJson[1] as NonNullable<typeof gmudSkillsJson[1]>;
    const skill = new RPG_Skill(data);

    expect(skill.name).toBe('化掌为刀');
    expect(skill.description).toContain('八卦游身掌');
    expect(skill.skillType).toBe(0);
    expect(skill.target).toBe(0);
    expect(skill.fpCost).toBe(200);
    expect(skill.requirements).toEqual([
      [16, 105],
      [12, 105],
      [-5, 200],
      [-4, 200],
    ]);
    expect(skill.useText[0]).toContain('混元一气功');
    expect(skill.endText[0]).toContain('收回内力');
    expect(skill.crashSkill).toEqual([2]);
  });
});
