export interface RPG_ArmorData {
  id: number;
  name: string;
  atk: number;
  pdef: number;
  mdef: number;
  eva: number;
  kind: number;
  price: number;
}

export class RPG_Armor {
  readonly id: number;
  readonly name: string;
  readonly atk: number;
  readonly pdef: number;
  readonly mdef: number;
  readonly eva: number;
  readonly kind: number;
  readonly price: number;

  constructor(data: Partial<RPG_ArmorData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.atk = data.atk ?? 0;
    this.pdef = data.pdef ?? 0;
    this.mdef = data.mdef ?? 0;
    this.eva = data.eva ?? 0;
    this.kind = data.kind ?? 0;
    this.price = data.price ?? 0;
  }
}
