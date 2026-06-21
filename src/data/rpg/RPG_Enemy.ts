export interface RPG_EnemyData {
  id: number;
  name: string;
  hp: number;
  maxhp: number;
  sp: number;
  maxsp: number;
  atk: number;
  pdef: number;
  mdef: number;
  agi: number;
  gold: number;
  exp: number;
  battler_name: string;
  actions: RPG_EnemyActionData[];
}

export interface RPG_EnemyActionData {
  kind: number;
  basic: number;
  skill_id: number;
  rating: number;
}

export class RPG_Enemy {
  readonly id: number;
  readonly name: string;
  readonly hp: number;
  readonly maxhp: number;
  readonly sp: number;
  readonly maxsp: number;
  readonly atk: number;
  readonly pdef: number;
  readonly mdef: number;
  readonly agi: number;
  readonly gold: number;
  readonly exp: number;
  readonly battlerName: string;
  readonly actions: RPG_EnemyActionData[];

  constructor(data: Partial<RPG_EnemyData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.hp = data.hp ?? 0;
    this.maxhp = data.maxhp ?? 0;
    this.sp = data.sp ?? 0;
    this.maxsp = data.maxsp ?? 0;
    this.atk = data.atk ?? 0;
    this.pdef = data.pdef ?? 0;
    this.mdef = data.mdef ?? 0;
    this.agi = data.agi ?? 10;
    this.gold = data.gold ?? 0;
    this.exp = data.exp ?? 0;
    this.battlerName = data.battler_name ?? '';
    this.actions = data.actions ?? [];
  }
}
