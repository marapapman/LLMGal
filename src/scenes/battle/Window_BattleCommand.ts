import { WindowBase } from '../../rgss/window/WindowBase';

export class Window_BattleCommand extends WindowBase {
  readonly commands: string[];
  index = 0;

  constructor(commands: string[], x = 0, y = 0, width = 160, height = 160) {
    super(x, y, width, height);
    this.commands = commands;
    this.refresh();
  }

  refresh(): void {
    this.contents.clear();
    for (let i = 0; i < this.commands.length; i++) {
      const color = i === this.index ? '#FFFF00' : '#FFFFFF';
      this.draw_text(8, i * 24, this.contents.width, 24, this.commands[i], { color });
    }
    this.cursor_rect = {
      x: 4,
      y: this.index * 24,
      width: this.contents.width - 8,
      height: 24,
    };
  }

  moveCursor(delta: number): void {
    this.index = (this.index + delta + this.commands.length) % this.commands.length;
    this.refresh();
  }
}
