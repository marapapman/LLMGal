import { describe, expect, it } from 'vitest';
import { RPG_Item } from '../../../src/data/rpg/RPG_Item';
import itemsJson from '../../../public/data/Items.json';
import gmudItemsJson from '../../../public/data/GmudItem.json';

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

  it('loads book metadata and kungfu list from GmudItem.json', () => {
    const data = gmudItemsJson[11] as NonNullable<typeof gmudItemsJson[11]>;
    const item = new RPG_Item(data);

    expect(item.id).toBe(11);
    expect(item.name).toBe('拳经');
    expect(item.description).toContain('拳经');
    expect(item.isBook).toBe(true);
    expect(item.skillList).toEqual([
      [2, 250],
      [43, 200],
    ]);
  });
});
