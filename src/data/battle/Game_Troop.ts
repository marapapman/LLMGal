import { Game_Enemy } from './Game_Enemy';
import { RPG_Enemy } from '../rpg/RPG_Enemy';
import type { RPG_TroopMemberData, RPG_TroopPageData } from '../rpg/RPG_Troop';

export interface TroopEventCondition {
  turnValid: boolean;
  turnA: number;
  turnB: number;
  enemyValid: boolean;
  enemyIndex: number;
  enemyHp: number;
  actorValid: boolean;
  actorId: number;
  actorHp: number;
  switchValid: boolean;
  switchId: number;
}

export interface TroopEventPage {
  condition: TroopEventCondition;
  span: number;
  list: unknown[];
}

export class Game_Troop {
  private readonly _enemyTemplates: (RPG_Enemy | null)[];
  private _enemies: Game_Enemy[] = [];
  private _pages: TroopEventPage[] = [];

  constructor(enemyTemplates: (RPG_Enemy | null)[] = []) {
    this._enemyTemplates = enemyTemplates;
  }

  get enemies(): readonly Game_Enemy[] {
    return this._enemies;
  }

  set enemies(value: Game_Enemy[]) {
    this._enemies = value;
  }

  get goldTotal(): number {
    return this._enemies.reduce((sum, e) => sum + e.dropGold, 0);
  }

  get expTotal(): number {
    return this._enemies.reduce((sum, e) => sum + e.exp, 0);
  }

  get pages(): readonly TroopEventPage[] {
    return this._pages;
  }

  setup(troopId: number, troopsData: unknown[] = []): void {
    const troopRecord = troopsData[troopId] as Record<string, unknown> | undefined;
    this._enemies = [];
    this._pages = [];

    if (!troopRecord) {
      return;
    }

    const members = (troopRecord.members ?? []) as RPG_TroopMemberData[];
    for (const member of members) {
      const template = this._enemyTemplates[member.enemy_id];
      if (template) {
        this._enemies.push(new Game_Enemy(template, member.enemy_id));
      }
    }

    this._pages = ((troopRecord.pages ?? []) as RPG_TroopPageData[]).map((page) => ({
      condition: {
        turnValid: page.condition.turn_valid,
        turnA: page.condition.turn_a,
        turnB: page.condition.turn_b,
        enemyValid: page.condition.enemy_valid,
        enemyIndex: page.condition.enemy_index,
        enemyHp: page.condition.enemy_hp,
        actorValid: page.condition.actor_valid,
        actorId: page.condition.actor_id,
        actorHp: page.condition.actor_hp,
        switchValid: page.condition.switch_valid,
        switchId: page.condition.switch_id,
      },
      span: page.span,
      list: page.list,
    }));
  }

  livingEnemies(): Game_Enemy[] {
    return this._enemies.filter((e) => !e.dead);
  }

  isDefeated(): boolean {
    return this._enemies.every((e) => e.dead);
  }
}
