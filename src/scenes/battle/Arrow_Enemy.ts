import { Arrow_Base } from './Arrow_Base';
import type { Game_Enemy } from '../../data/battle/Game_Enemy';

export class Arrow_Enemy extends Arrow_Base {
  private readonly _enemies: Game_Enemy[];
  private _index = 0;

  constructor(enemies: Game_Enemy[]) {
    super();
    this._enemies = enemies;
  }

  get index(): number {
    return this._index;
  }

  set index(value: number) {
    this._index = Math.max(0, Math.min(value, this._enemies.length - 1));
    const enemy = this._enemies[this._index];
    if (enemy) {
      this.moveTo(480, 160 + this._index * 32);
    }
  }

  next(): void {
    this.index = (this._index + 1) % this._enemies.length;
  }

  target(): Game_Enemy {
    return this._enemies[this._index];
  }
}
