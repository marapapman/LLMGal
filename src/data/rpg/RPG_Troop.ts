export interface RPG_TroopConditionData {
  turn_valid: boolean;
  turn_a: number;
  turn_b: number;
  enemy_valid: boolean;
  enemy_index: number;
  enemy_hp: number;
  actor_valid: boolean;
  actor_id: number;
  actor_hp: number;
  switch_valid: boolean;
  switch_id: number;
}

export interface RPG_TroopPageData {
  condition: RPG_TroopConditionData;
  span: number;
  list: unknown[];
}

export interface RPG_TroopMemberData {
  enemy_id: number;
  x: number;
  y: number;
  hidden: boolean;
  immortal: boolean;
}

export interface RPG_TroopData {
  id: number;
  name: string;
  members: RPG_TroopMemberData[];
  pages: RPG_TroopPageData[];
}

export class RPG_Troop {
  readonly id: number;
  readonly name: string;
  readonly members: RPG_TroopMemberData[];
  readonly pages: RPG_TroopPageData[];

  constructor(data: Partial<RPG_TroopData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.members = data.members ?? [];
    this.pages = data.pages ?? [];
  }
}
