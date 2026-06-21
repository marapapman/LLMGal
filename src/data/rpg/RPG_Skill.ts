export interface RPG_SkillData {
  id: number;
  name: string;
  sp_cost: number;
  atk_f: number;
  int_f: number;
  hit: number;
  animation1_id: number;
  animation2_id: number;
  occasion: number;
}

export class RPG_Skill {
  readonly id: number;
  readonly name: string;
  readonly spCost: number;
  readonly atkF: number;
  readonly intF: number;
  readonly hitRating: number;
  readonly animation: number;
  readonly occasion: number;

  constructor(data: Partial<RPG_SkillData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.spCost = data.sp_cost ?? 0;
    this.atkF = data.atk_f ?? 0;
    this.intF = data.int_f ?? 0;
    this.hitRating = data.hit ?? 100;
    this.animation = data.animation1_id ?? data.animation2_id ?? 0;
    this.occasion = data.occasion ?? 0;
  }
}
