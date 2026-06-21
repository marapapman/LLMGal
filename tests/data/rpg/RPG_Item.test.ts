import { describe, expect, it } from 'vitest';
import { RPG_Item } from '../../../src/data/rpg/RPG_Item';
import itemsJson from '../../../public/data/Items.json';

describe('RPG_Item', () => {
  it('loads item 1 from real Items.json', () => {
    const data = itemsJson[1] as NonNullable<typeof itemsJson[1]>;
    const item = new RPG_Item(data);

    expect(item.id).toBe(data.id);
    expect(item.name).toBe(data.name);
    expect(item.consumable).toBe(true);
    expect(item.price).toBe(data.price);
    expect(item.hpEffect).toBeGreaterThan(0);
    expect(item.scope).toBe(data.scope);
    expect(item.occasion).toBe(data.occasion);
  });

  it('handles null slot safely', () => {
    const item = new RPG_Item({});

    expect(item.id).toBe(0);
    expect(item.name).toBe('');
    expect(item.hpEffect).toBe(0);
    expect(item.spEffect).toBe(0);
  });
});
