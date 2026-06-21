import { Game_Battler } from './Game_Battler';
import { RPG_Enemy, type RPG_EnemyActionData } from '../rpg/RPG_Enemy';

export interface Game_EnemyAction {
  kind: number;
  basic: number;
  skillId: number;
  rating: number;
}

export class Game_Enemy extends Game_Battler {
  private readonly _id: number;
  private readonly _enemy: RPG_Enemy;
  private readonly _dropGold: number;
  private readonly _actionPattern: Game_EnemyAction[];

  constructor(enemy: RPG_Enemy | unknown, id = 0) {
    super();
    this._enemy = enemy instanceof RPG_Enemy ? enemy : new RPG_Enemy(enemy as Record<string, unknown>);
    this._id = id || this._enemy.id;
    this._dropGold = this._enemy.gold;

    this._maxhp = this._enemy.maxhp;
    this._hp = this._enemy.hp;
    this._maxsp = this._enemy.maxsp;
    this._sp = this._enemy.sp;
    this._atk = this._enemy.atk;
    this._pdef = this._enemy.pdef;
    this._mdef = this._enemy.mdef;
    this._agi = this._enemy.agi;

    this._actionPattern = this._enemy.actions.map((a: RPG_EnemyActionData) => ({
      kind: a.kind,
      basic: a.basic,
      skillId: a.skill_id,
      rating: a.rating,
    }));
  }

  get id(): number {
    return this._id;
  }

  get name(): string {
    return this._enemy.name;
  }

  get dropGold(): number {
    return this._dropGold;
  }

  get exp(): number {
    return this._enemy.exp;
  }

  get battlerName(): string {
    return this._enemy.battlerName;
  }

  get actionPattern(): readonly Game_EnemyAction[] {
    return this._actionPattern;
  }
}
