export interface RPG_WeaponData {
	id: number;
	name: string;
	atk: number;
	pdef: number;
	mdef: number;
	price: number;
	str_plus: number;
	agi_plus: number;
	int_plus: number;
	dex_plus: number;
	type: number;
}

export class RPG_Weapon {
	readonly id: number;
	readonly name: string;
	readonly atk: number;
	readonly pdef: number;
	readonly mdef: number;
	readonly price: number;
	readonly str_plus: number;
	readonly agi_plus: number;
	readonly int_plus: number;
	readonly dex_plus: number;
	readonly type: number;

	constructor(data: Partial<RPG_WeaponData> & { id?: number; name?: string }) {
		this.id = data.id ?? 0;
		this.name = data.name ?? "";
		this.atk = data.atk ?? 0;
		this.pdef = data.pdef ?? 0;
		this.mdef = data.mdef ?? 0;
		this.price = data.price ?? 0;
		this.str_plus = data.str_plus ?? 0;
		this.agi_plus = data.agi_plus ?? 0;
		this.int_plus = data.int_plus ?? 0;
		this.dex_plus = data.dex_plus ?? 0;
		this.type = data.type ?? 0;
	}
}
