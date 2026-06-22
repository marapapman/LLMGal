import type { Game_Actor } from './Game_Actor';
import type { Game_Actors } from './Game_Actors';

const MAX_GOLD = 9_999_999;
const MAX_ITEM_COUNT = 99;
const MAX_PARTY_SIZE = 4;

export interface InventorySlot {
  id: number;
  count: number;
  type: 'item' | 'weapon' | 'armor';
}

export class Game_Party {
  private readonly _gameActors: Game_Actors | undefined;
  private readonly _actors: Game_Actor[] = [];
  private readonly _items = new Map<number, number>();
  private readonly _weapons = new Map<number, number>();
  private readonly _armors = new Map<number, number>();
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

  gainWeapon(itemId: number, amount: number): void {
    if (itemId <= 0) {
      return;
    }
    const next = Math.max(0, Math.min(this.weaponNumber(itemId) + amount, MAX_ITEM_COUNT));
    if (next === 0) {
      this._weapons.delete(itemId);
    } else {
      this._weapons.set(itemId, next);
    }
  }

  loseWeapon(itemId: number, amount: number): void {
    this.gainWeapon(itemId, -amount);
  }

  weaponNumber(itemId: number): number {
    return this._weapons.get(itemId) ?? 0;
  }

  gainArmor(itemId: number, amount: number): void {
    if (itemId <= 0) {
      return;
    }
    const next = Math.max(0, Math.min(this.armorNumber(itemId) + amount, MAX_ITEM_COUNT));
    if (next === 0) {
      this._armors.delete(itemId);
    } else {
      this._armors.set(itemId, next);
    }
  }

  loseArmor(itemId: number, amount: number): void {
    this.gainArmor(itemId, -amount);
  }

  armorNumber(itemId: number): number {
    return this._armors.get(itemId) ?? 0;
  }

  inventory(): InventorySlot[] {
    const slots: InventorySlot[] = [];
    for (const [id, count] of this._items) {
      slots.push({ id, count, type: 'item' });
    }
    for (const [id, count] of this._weapons) {
      slots.push({ id, count, type: 'weapon' });
    }
    for (const [id, count] of this._armors) {
      slots.push({ id, count, type: 'armor' });
    }
    return slots;
  }

  loseInventory(slot: InventorySlot, amount = 1): void {
    switch (slot.type) {
      case 'item':
        this.loseItem(slot.id, amount);
        break;
      case 'weapon':
        this.loseWeapon(slot.id, amount);
        break;
      case 'armor':
        this.loseArmor(slot.id, amount);
        break;
    }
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

  toJSON(): unknown {
    return {
      actorIds: this._actors.map((a) => a.id),
      gold: this._gold,
      items: Array.from(this._items.entries()),
      weapons: Array.from(this._weapons.entries()),
      armors: Array.from(this._armors.entries()),
    };
  }

  restore(data: unknown): void {
    const record = data as Record<string, unknown>;
    this._actors.length = 0;
    for (const id of (record.actorIds as number[] | undefined) ?? []) {
      this.addActor(id);
    }
    this._gold = (record.gold as number) ?? 0;
    this._items.clear();
    for (const [id, count] of (record.items as [number, number][] | undefined) ?? []) {
      this._items.set(id, count);
    }
    this._weapons.clear();
    for (const [id, count] of (record.weapons as [number, number][] | undefined) ?? []) {
      this._weapons.set(id, count);
    }
    this._armors.clear();
    for (const [id, count] of (record.armors as [number, number][] | undefined) ?? []) {
      this._armors.set(id, count);
    }
  }
}
