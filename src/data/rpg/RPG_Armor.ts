export interface RPG_ArmorData {
	id: number;
	name: string;
	atk: number;
	pdef: number;
	mdef: number;
	eva: number;
	str_plus: number;
	agi_plus: number;
	int_plus: number;
	dex_plus: number;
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
	readonly str_plus: number;
	readonly agi_plus: number;
	readonly int_plus: number;
	readonly dex_plus: number;
	readonly kind: number;
	readonly price: number;

	constructor(data: Partial<RPG_ArmorData> & { id?: number; name?: string }) {
		this.id = data.id ?? 0;
		this.name = data.name ?? "";
		this.atk = data.atk ?? 0;
		this.pdef = data.pdef ?? 0;
		this.mdef = data.mdef ?? 0;
		this.eva = data.eva ?? 0;
		this.str_plus = data.str_plus ?? 0;
		this.agi_plus = data.agi_plus ?? 0;
		this.int_plus = data.int_plus ?? 0;
		this.dex_plus = data.dex_plus ?? 0;
		this.kind = data.kind ?? 0;
		this.price = data.price ?? 0;
	}
}
