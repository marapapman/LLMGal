export interface RPG_SkillData {
  id: number;
  name: string;
  description?: string;
  sp_cost: number;
  hp_cost?: number;
  fp_cost?: number;
  mp_cost?: number;
  atk_f: number;
  int_f: number;
  hit: number;
  animation1_id: number;
  animation2_id: number;
  occasion: number;
  type?: number;
  target?: number;
  require?: unknown[];
  use_text?: unknown[];
  success_text?: unknown[];
  equal_text?: unknown[];
  fail_text?: unknown[];
  end_text?: unknown[];
  crash_skill?: unknown[];
  magic_data?: unknown[];
}

export type SkillRequirement = readonly [number, number];

function parseNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function parseNumberList(value: unknown): number[] {
  return Array.isArray(value) ? value.map((entry) => parseNumber(entry)) : [];
}

function parseTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((entry) => String(entry ?? "")) : [];
}

function parseRequirement(value: unknown): SkillRequirement | null {
  if (!Array.isArray(value) || value.length < 2) {
    return null;
  }
  return [parseNumber(value[0]), parseNumber(value[1])];
}

export class RPG_Skill {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly spCost: number;
  readonly hpCost: number;
  readonly fpCost: number;
  readonly mpCost: number;
  readonly atkF: number;
  readonly intF: number;
  readonly hitRating: number;
  readonly animation: number;
  readonly occasion: number;
  readonly skillType: number;
  readonly target: number;
  readonly requirements: readonly SkillRequirement[];
  readonly useText: readonly string[];
  readonly successText: readonly string[];
  readonly equalText: readonly string[];
  readonly failText: readonly string[];
  readonly endText: readonly string[];
  readonly crashSkill: readonly number[];
  readonly magicData: readonly unknown[];

  constructor(data: Partial<RPG_SkillData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.description = data.description ?? '';
    this.spCost = data.sp_cost ?? 0;
    this.hpCost = data.hp_cost ?? 0;
    this.fpCost = data.fp_cost ?? this.spCost;
    this.mpCost = data.mp_cost ?? 0;
    this.atkF = data.atk_f ?? 0;
    this.intF = data.int_f ?? 0;
    this.hitRating = data.hit ?? 100;
    this.animation = data.animation1_id ?? data.animation2_id ?? 0;
    this.occasion = data.occasion ?? 0;
    this.skillType = data.type ?? 0;
    this.target = data.target ?? 0;
    this.requirements = (data.require ?? [])
      .map((entry) => parseRequirement(entry))
      .filter((entry): entry is SkillRequirement => entry != null);
    this.useText = parseTextList(data.use_text);
    this.successText = parseTextList(data.success_text);
    this.equalText = parseTextList(data.equal_text);
    this.failText = parseTextList(data.fail_text);
    this.endText = parseTextList(data.end_text);
    this.crashSkill = parseNumberList(data.crash_skill);
    this.magicData = Array.isArray(data.magic_data) ? [...data.magic_data] : [];
  }
}
