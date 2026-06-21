import { WindowBase } from './WindowBase';
import type { Game_Actor } from '../../data/Game_Actor';

export class Window_Status extends WindowBase {
  private readonly _actor: Game_Actor;

  constructor(x: number, y: number, width: number, height: number, actor: Game_Actor) {
    super(x, y, width, height);
    this._actor = actor;
    this.refresh();
  }

  get actor(): Game_Actor {
    return this._actor;
  }

  refresh(): void {
    super.refresh();
    this.draw_text_content();
  }

  private draw_text_content(): void {
    const actor = this._actor;
    const lineHeight = 28;
    let y = 8;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `${actor.name}  Lv${actor.level}`, { align: 'left' });
    y += lineHeight;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `HP ${actor.hp}/${actor.maxhp}`, { align: 'left' });
    y += lineHeight;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `SP ${actor.sp}/${actor.maxsp}`, { align: 'left' });
    y += lineHeight;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `攻 ${actor.atk}  防 ${actor.def}`, { align: 'left' });
    y += lineHeight;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `精 ${actor.spi}  敏 ${actor.agi}`, { align: 'left' });
    y += lineHeight;

    this.contents.draw_text(16, y, this.width - 32, lineHeight, `EXP ${actor.exp}`, { align: 'left' });
    y += lineHeight;

    for (let i = 0; i < actor.equips.length; i++) {
      const equip = actor.equips[i];
      const label = this._equipLabel(i);
      const name = equip?.name ?? '（无）';
      this.contents.draw_text(16, y, this.width - 32, lineHeight, `${label} ${name}`, { align: 'left' });
      y += lineHeight;
    }

    this._syncPhaserText();
  }

  private _equipLabel(index: number): string {
    const labels = ['武器', '盾', '头', '身', '饰品'];
    return labels[index] ?? '装备';
  }
}
