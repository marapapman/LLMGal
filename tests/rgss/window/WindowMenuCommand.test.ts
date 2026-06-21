import { describe, it, expect } from 'vitest';
import { Window_MenuCommand } from '../../../src/rgss/window/Window_MenuCommand';

describe('Window_MenuCommand', () => {
  it('lists all six menu commands', () => {
    const win = new Window_MenuCommand(0, 0, 192, 192);
    expect(win.item_max).toBe(6);
    expect(win.get_command_name(0)).toBe('物品');
    expect(win.get_command_name(5)).toBe('退出');
  });

  it('starts at index 0', () => {
    const win = new Window_MenuCommand(0, 0, 192, 192);
    expect(win.index).toBe(0);
  });
});
