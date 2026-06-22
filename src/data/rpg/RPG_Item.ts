export interface RPG_ItemData {
  id: number;
  name: string;
  description?: string;
  recover_hp_rate: number;
  recover_sp_rate: number;
  recover_hp: number;
  recover_sp: number;
  price: number;
  consumable: boolean;
  scope: number;
  occasion: number;
  is_book?: boolean;
  skill_list?: unknown[];
}

export type ItemSkillTuple = readonly [number, number];

function parseNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function parseSkillTuple(value: unknown): ItemSkillTuple | null {
  if (!Array.isArray(value) || value.length < 2) {
    return null;
  }
  return [
    Math.max(0, Math.floor(parseNumber(value[0]))),
    Math.max(0, Math.floor(parseNumber(value[1]))),
  ];
}

export class RPG_Item {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly hpEffect: number;
  readonly spEffect: number;
  readonly price: number;
  readonly consumable: boolean;
  readonly scope: number;
  readonly occasion: number;
  readonly isBook: boolean;
  readonly skillList: readonly ItemSkillTuple[];

  constructor(data: Partial<RPG_ItemData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.description = data.description ?? '';
    this.hpEffect = (data.recover_hp_rate ?? 0) + (data.recover_hp ?? 0);
    this.spEffect = (data.recover_sp_rate ?? 0) + (data.recover_sp ?? 0);
    this.price = data.price ?? 0;
    this.consumable = data.consumable ?? true;
    this.scope = data.scope ?? 0;
    this.occasion = data.occasion ?? 0;
    this.isBook = data.is_book ?? false;
    this.skillList = (data.skill_list ?? [])
      .map((entry) => parseSkillTuple(entry))
      .filter((entry): entry is ItemSkillTuple => entry != null);
  }
}
