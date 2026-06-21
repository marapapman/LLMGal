import { describe, it, expect } from 'vitest';
import { Game_Party } from '../../../src/data/Game_Party';
import { Window_Item } from '../../../src/rgss/window/Window_Item';

describe('Window_Item', () => {
  it('shows party items with name, count and type', () => {
    const party = new Game_Party();
    party.gainItem(1, 5);
    party.gainWeapon(1, 2);

    const win = new Window_Item(0, 0, 640, 480, party);
    const entries = win.entries;

    expect(entries.length).toBe(2);
    expect(entries[0]?.type).toBe('item');
    expect(entries[0]?.count).toBe(5);
    expect(entries[0]?.name).not.toBe('');
    expect(entries[1]?.type).toBe('weapon');
    expect(entries[1]?.count).toBe(2);
  });

  it('updates selected item description via callback', () => {
    const party = new Game_Party();
    party.gainItem(1, 1);

    let selectedDescription = '';
    const win = new Window_Item(0, 0, 640, 480, party, (entry) => {
      selectedDescription = entry?.description ?? '';
    });

    expect(win.selectedItem).not.toBeNull();
    expect(selectedDescription).not.toBe('');
  });
});
