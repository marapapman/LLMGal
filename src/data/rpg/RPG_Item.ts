export interface RPG_ItemData {
  id: number;
  name: string;
  recover_hp_rate: number;
  recover_sp_rate: number;
  recover_hp: number;
  recover_sp: number;
  price: number;
  consumable: boolean;
  scope: number;
  occasion: number;
}

export class RPG_Item {
  readonly id: number;
  readonly name: string;
  readonly hpEffect: number;
  readonly spEffect: number;
  readonly price: number;
  readonly consumable: boolean;
  readonly scope: number;
  readonly occasion: number;

  constructor(data: Partial<RPG_ItemData> & { id?: number; name?: string }) {
    this.id = data.id ?? 0;
    this.name = data.name ?? '';
    this.hpEffect = (data.recover_hp_rate ?? 0) + (data.recover_hp ?? 0);
    this.spEffect = (data.recover_sp_rate ?? 0) + (data.recover_sp ?? 0);
    this.price = data.price ?? 0;
    this.consumable = data.consumable ?? true;
    this.scope = data.scope ?? 0;
    this.occasion = data.occasion ?? 0;
  }
}
