import { describe, expect, it } from 'vitest';
import { RPG_Weapon } from '../../../src/data/rpg/RPG_Weapon';
import weaponsJson from '../../../public/data/Weapons.json';

describe('RPG_Weapon', () => {
  it('loads weapon 1 from real Weapons.json', () => {
    const data = weaponsJson[1] as NonNullable<typeof weaponsJson[1]>;
    const weapon = new RPG_Weapon(data);

    expect(weapon.id).toBe(data.id);
    expect(weapon.name).toBe(data.name);
    expect(weapon.atk).toBe(data.atk);
    expect(weapon.pdef).toBe(data.pdef);
    expect(weapon.mdef).toBe(data.mdef);
    expect(weapon.price).toBe(data.price);
  });

  it('handles null slot safely', () => {
    const weapon = new RPG_Weapon({});

    expect(weapon.id).toBe(0);
    expect(weapon.name).toBe('');
    expect(weapon.atk).toBe(0);
  });
});
