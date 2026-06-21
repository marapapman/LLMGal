import { describe, expect, it } from 'vitest';
import { RPG_Armor } from '../../../src/data/rpg/RPG_Armor';
import armorsJson from '../../../public/data/Armors.json';

describe('RPG_Armor', () => {
  it('loads armor 1 from real Armors.json', () => {
    const data = armorsJson[1] as NonNullable<typeof armorsJson[1]>;
    const armor = new RPG_Armor(data);

    expect(armor.id).toBe(data.id);
    expect(armor.name).toBe(data.name);
    expect(armor.pdef).toBe(data.pdef);
    expect(armor.mdef).toBe(data.mdef);
    expect(armor.eva).toBe(data.eva);
    expect(armor.kind).toBe(data.kind);
  });

  it('handles null slot safely', () => {
    const armor = new RPG_Armor({});

    expect(armor.id).toBe(0);
    expect(armor.name).toBe('');
    expect(armor.pdef).toBe(0);
  });
});
