import { WindowBase } from '../../rgss/window/WindowBase';
import type { Game_Battler } from '../../data/battle/Game_Battler';

export class Window_BattleStatus extends WindowBase {
  private readonly _battlers: Game_Battler[];

  constructor(battlers: Game_Battler[], x = 0, y = 0, width = 640, height = 96) {
    super(x, y, width, height);
    this._battlers = battlers;
    this.refresh();
  }

  refresh(): void {
    this.contents.clear();
    for (let i = 0; i < this._battlers.length; i++) {
      const b = this._battlers[i];
      const y = i * 24;
      this.draw_text(4, y, 200, 24, `${b.name} HP:${b.hp}/${b.maxhp} SP:${b.sp}/${b.maxsp}`);
    }
  }

  update(): void {
    super.update();
    this.refresh();
  }
}
