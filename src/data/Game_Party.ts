import type { Game_Actor } from './Game_Actor';
import type { Game_Actors } from './Game_Actors';

const MAX_GOLD = 9_999_999;
const MAX_ITEM_COUNT = 99;
const MAX_PARTY_SIZE = 4;

export class Game_Party {
  private readonly _gameActors: Game_Actors | undefined;
  private readonly _actors: Game_Actor[] = [];
  private readonly _items = new Map<number, number>();
  private _gold = 0;

  constructor(gameActors?: Game_Actors) {
    this._gameActors = gameActors;
  }

  get actors(): readonly Game_Actor[] {
    return this._actors;
  }

  get gold(): number {
    return this._gold;
  }

  gainGold(amount: number): void {
    this._gold = Math.max(0, Math.min(this._gold + amount, MAX_GOLD));
  }

  loseGold(amount: number): void {
    this.gainGold(-amount);
  }

  gainItem(itemId: number, amount: number): void {
    if (itemId <= 0) {
      return;
    }
    const next = Math.max(0, Math.min(this.itemNumber(itemId) + amount, MAX_ITEM_COUNT));
    if (next === 0) {
      this._items.delete(itemId);
    } else {
      this._items.set(itemId, next);
    }
  }

  loseItem(itemId: number, amount: number): void {
    this.gainItem(itemId, -amount);
  }

  itemNumber(itemId: number): number {
    return this._items.get(itemId) ?? 0;
  }

  addActor(actorId: number): void {
    const actor = this._gameActors?.get(actorId);
    if (!actor) {
      return;
    }
    if (this._actors.length >= MAX_PARTY_SIZE || this._actors.includes(actor)) {
      return;
    }
    this._actors.push(actor);
  }

  removeActor(actorId: number): void {
    const actor = this._gameActors?.get(actorId);
    if (!actor) {
      return;
    }
    const index = this._actors.indexOf(actor);
    if (index >= 0) {
      this._actors.splice(index, 1);
    }
  }

  gainExp(amount: number): void {
    for (const actor of this._actors) {
      actor.gainExp(amount);
    }
  }
}
