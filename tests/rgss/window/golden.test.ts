import { describe, it, expect, vi } from 'vitest';
import { WindowCommand } from '../../../src/rgss/window/WindowCommand';
import { WindowHelp } from '../../../src/rgss/window/WindowHelp';
import { WindowBase } from '../../../src/rgss/window/WindowBase';
import { WindowSelectable } from '../../../src/rgss/window/WindowSelectable';

class ArrowSelectable extends WindowSelectable {
  drawUp(x: number, y: number): void { this.draw_arrow_up(x, y); }
  drawDown(x: number, y: number): void { this.draw_arrow_down(x, y); }
}

function createWindowScene() {
  const scene = {
    sys: {},
    add: {
      image: vi.fn(),
      container: vi.fn(() => ({
        add: vi.fn(),
        removeAll: vi.fn(),
        destroy: vi.fn(),
        setVisible: vi.fn(),
        setDepth: vi.fn(),
      })),
      graphics: vi.fn(() => ({
        fillStyle: vi.fn(),
        fillRect: vi.fn(),
        clear: vi.fn(),
        destroy: vi.fn(),
      })),
      text: vi.fn((_x: number, _y: number, _content: string, _style?: unknown) => ({
        destroy: vi.fn(),
      })),
    },
  };
  return scene;
}

describe('RGSS Window System - Golden Tests', () => {
  describe('WindowCommand', () => {
    it('new WindowCommand([新游戏,继续,退出]) → item_max===3, index===0', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['新游戏', '继续', '退出']);
      expect(cmd.item_max).toBe(3);
      expect(cmd.index).toBe(0);
    });

    it('simulated DOWN → index===1', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['新游戏', '继续', '退出']);
      cmd.cursor_down();
      expect(cmd.index).toBe(1);
    });

    it('wrap from last back to 0', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['新游戏', '继续', '退出']);
      cmd.cursor_down();
      cmd.cursor_down();
      cmd.cursor_down();
      expect(cmd.index).toBe(0);
    });

    it('cursor lands on disabled items instead of skipping them', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['A', 'B', 'C']);
      cmd.disable_item(1);
      expect(cmd.index).toBe(0);
      cmd.cursor_down();
      expect(cmd.index).toBe(1);
      cmd.cursor_down();
      expect(cmd.index).toBe(2);
      cmd.cursor_down();
      expect(cmd.index).toBe(0);
    });

    it('is_enabled returns correct values', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['A', 'B', 'C']);
      expect(cmd.is_enabled(0)).toBe(true);
      cmd.disable_item(1);
      expect(cmd.is_enabled(1)).toBe(false);
      expect(cmd.is_enabled(2)).toBe(true);
    });

    it('callback is called on index change', () => {
      let calledWith = -1;
      const cmd = new WindowCommand(0, 0, 100, 100, ['A', 'B', 'C'], (i) => { calledWith = i; });
      cmd.cursor_down();
      expect(calledWith).toBe(1);
    });

    it('change_item updates a command label and redraws it', () => {
      const cmd = new WindowCommand(0, 0, 160, 96, ['名称：------', '确认']);

      cmd.change_item(0, '名称：HERO');

      expect(cmd.get_command_name(0)).toBe('名称：HERO');
      expect(cmd.contents.textOps.map((op) => op.text)).toContain('名称：HERO');
    });

    it('cursor rect y aligns with text ops for each row', () => {
      const cmd = new WindowCommand(0, 0, 192, 128, ['新游戏', '继续', '退出']);
      cmd.refresh();
      for (let i = 0; i < cmd.item_max; i++) {
        cmd.index = i;
        cmd.update_cursor_rect();
        const textOp = cmd.contents.textOps[i];
        expect(cmd.cursor_rect.y).toBe(textOp.y);
      }
    });

    it('cursor_up also lands on disabled items', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, ['A', 'B', 'C']);
      cmd.disable_item(1);
      cmd.index = 2;
      cmd.cursor_up();
      expect(cmd.index).toBe(1);
      cmd.cursor_up();
      expect(cmd.index).toBe(0);
      cmd.cursor_up();
      expect(cmd.index).toBe(2);
    });

    it('empty command list does not crash', () => {
      const cmd = new WindowCommand(0, 0, 100, 100, []);
      expect(cmd.item_max).toBe(0);
      expect(cmd.index).toBe(-1);
      expect(() => cmd.cursor_down()).not.toThrow();
      expect(cmd.index).toBe(-1);
    });
  });

  describe('WindowHelp', () => {
    it('set_text displays text', () => {
      const help = new WindowHelp(0, 0, 100, 100);
      help.set_text('テスト');
      expect(help.text).toBe('テスト');
      expect(help.text2).toBe('');
    });

    it('set_text with two lines', () => {
      const help = new WindowHelp(0, 0, 100, 100);
      help.set_text('Line1', 'Line2');
      expect(help.text).toBe('Line1');
      expect(help.text2).toBe('Line2');
    });

    it('clear resets text', () => {
      const help = new WindowHelp(0, 0, 100, 100);
      help.set_text('Something');
      help.clear();
      expect(help.text).toBe('');
    });

    it('resyncs Phaser text after set_text on a bound scene', () => {
      const scene = createWindowScene();
      const help = new WindowHelp(0, 0, 160, 80);
      help.bindScene(scene);

      help.set_text('Line1', 'Line2');

      const textCalls = scene.add.text.mock.calls.map((call) => call[2]);
      expect(textCalls).toContain('Line1');
      expect(textCalls).toContain('Line2');
    });

    it('defers Phaser text sync when renderer context is temporarily unavailable', () => {
      const scene = createWindowScene();
      Object.assign(scene.sys, { game: { renderer: { context: null as unknown } } });
      const help = new WindowHelp(0, 0, 160, 80);
      help.bindScene(scene);

      expect(() => help.set_text('Deferred')).not.toThrow();
      expect(help.contents.textOps.map((op) => op.text)).toContain('Deferred');
      expect(scene.add.text).not.toHaveBeenCalledWith(
        expect.any(Number),
        expect.any(Number),
        'Deferred',
        expect.anything(),
      );

      (scene.sys as { game: { renderer: { context: unknown } } }).game.renderer.context = {};
      help.update();

      const textCalls = scene.add.text.mock.calls.map((call) => call[2]);
      expect(textCalls).toContain('Deferred');
    });
  });

  describe('Window_Base', () => {
    it('draws background and border (check draw calls non-empty)', () => {
      const win = new WindowBase(0, 0, 100, 100);
      const fillRectCalls: unknown[][] = [];
      const origFill = win.contents.fill_rect.bind(win.contents);
      win.contents.fill_rect = (...args: Parameters<typeof win.contents.fill_rect>) => {
        fillRectCalls.push(args);
        return origFill(...args);
      };
      win.refresh();
      expect(fillRectCalls.length).toBeGreaterThan(0);
    });

    it('draws 9-slice background with multiple fill_rect calls', () => {
      const win = new WindowBase(0, 0, 100, 100);
      const fillRectCalls: unknown[][] = [];
      const origFill = win.contents.fill_rect.bind(win.contents);
      win.contents.fill_rect = (...args: Parameters<typeof win.contents.fill_rect>) => {
        fillRectCalls.push(args);
        return origFill(...args);
      };
      win.refresh();
      expect(fillRectCalls.length).toBeGreaterThanOrEqual(9);
    });

    it('draws cursor rect', () => {
      const win = new WindowBase(0, 0, 100, 100);
      const fillRectCalls: unknown[][] = [];
      const origFill = win.contents.fill_rect.bind(win.contents);
      win.contents.fill_rect = (...args: Parameters<typeof win.contents.fill_rect>) => {
        fillRectCalls.push(args);
        return origFill(...args);
      };
      win.draw_cursor_rect(4, 4, 32, 16);
      expect(fillRectCalls.length).toBeGreaterThan(0);
    });

    it('dispose marks contents disposed', () => {
      const win = new WindowBase(0, 0, 100, 100);
      win.dispose();
      expect(win.disposed).toBe(true);
      expect(win.contents.disposed).toBe(true);
    });
  });

  describe('Window_Selectable', () => {
    it('initializes index to 0 with items', () => {
      const sel = new WindowSelectable(0, 0, 100, 100, 5, 16);
      expect(sel.index).toBe(0);
      expect(sel.item_max).toBe(5);
    });

    it('empty list keeps index at -1', () => {
      const sel = new WindowSelectable(0, 0, 100, 100, 0, 16);
      expect(sel.index).toBe(-1);
      expect(() => sel.cursor_down()).not.toThrow();
      expect(sel.index).toBe(-1);
    });

    it('update_cursor_rect reflects current index', () => {
      const sel = new WindowSelectable(0, 0, 100, 100, 3, 16);
      sel.cursor_down();
      sel.update_cursor_rect();
      expect(sel.cursor_rect.y).toBe(16);
      expect(sel.cursor_rect.height).toBe(16);
    });

    it('draws up and down arrows without throwing', () => {
      const sel = new ArrowSelectable(0, 0, 100, 100, 3, 16);
      expect(() => sel.drawUp(40, 4)).not.toThrow();
      expect(() => sel.drawDown(40, 60)).not.toThrow();
    });
  });
});
