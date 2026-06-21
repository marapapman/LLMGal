import { Arrow_Base } from './Arrow_Base';
import type { Game_Actor } from '../../data/Game_Actor';

export class Arrow_Actor extends Arrow_Base {
  private readonly _actors: Game_Actor[];
  private _index = 0;

  constructor(actors: Game_Actor[]) {
    super();
    this._actors = actors;
  }

  get index(): number {
    return this._index;
  }

  set index(value: number) {
    this._index = Math.max(0, Math.min(value, this._actors.length - 1));
    this.moveTo(64, 160 + this._index * 32);
  }

  next(): void {
    this.index = (this._index + 1) % this._actors.length;
  }

  target(): Game_Actor {
    return this._actors[this._index];
  }
}
