import {
	Game_Battler,
	type BattlerInit,
	type BattlerState,
} from "./battle/Game_Battler";

export interface EquipItem {
	id: number;
	name?: string;
	atk?: number;
	def?: number;
	spi?: number;
	agi?: number;
	str_plus?: number;
	agi_plus?: number;
	int_plus?: number;
	dex_plus?: number;
}

export interface ActorData {
	id?: number;
	name?: string;
	character_name?: string;
	class_id?: number;
	class_name?: string;
	initial_level?: number;
	final_level?: number;
	exp_basis?: number;
	exp_inflation?: number;
	parameters?: number[][];
	weapon_id?: number;
	skills?: number[];
}

const MAX_EXP = 4_294_967_295;

export class Game_Actor extends Game_Battler {
	readonly id: number;
	name: string;
	readonly characterName: string;
	readonly classId: number;

	private readonly _parameters: number[][];
	private readonly _finalLevel: number;
	private readonly _expBasis: number;
	private readonly _expInflation: number;
	private readonly _equips: (EquipItem | null)[] = [
		null,
		null,
		null,
		null,
		null,
	];
	private readonly _className: string;
	private readonly _skills: number[] = [];

	private _level: number;
	private _exp: number;
	private _pot = 0;

	constructor(actorData: ActorData, coreData?: unknown) {
		const init: BattlerInit = {};
		super(init);
		void coreData;

		this.id = actorData.id ?? 0;
		this.name = actorData.name ?? "";
		this.characterName = actorData.character_name ?? "";
		this.classId = actorData.class_id ?? 0;

		this._parameters = actorData.parameters?.length
			? actorData.parameters
			: [[0, 0, 0, 0, 0, 0]];
		this._finalLevel =
			(actorData.final_level ?? 0) > 1
				? actorData.final_level!
				: this._parameters.length - 1;
		this._expBasis = actorData.exp_basis ?? 30;
		this._expInflation = actorData.exp_inflation ?? 30;

		this._level = Math.max(1, actorData.initial_level ?? 1);
		this._exp = 0;
		this._className = actorData.class_name ?? "";
		for (const skillId of actorData.skills ?? []) {
			this._skills.push(skillId);
		}

		this.refreshParams();
		this._hp = this._maxhp;
		this._sp = this._maxsp;
	}

	get level(): number {
		return this._level;
	}

	get exp(): number {
		return this._exp;
	}

	get pot(): number {
		return this._pot;
	}

	get maxhp(): number {
		return this._maxhp;
	}

	get maxsp(): number {
		return this._maxsp;
	}

	get hp(): number {
		return this._hp;
	}

	set hp(value: number) {
		this._hp = Math.max(0, Math.min(value, this._maxhp));
	}

	get sp(): number {
		return this._sp;
	}

	set sp(value: number) {
		this._sp = Math.max(0, Math.min(value, this._maxsp));
	}

	get mdef(): number {
		return this._mdef + this.equipParam("spi");
	}

	get pdef(): number {
		return this.def;
	}

	get className(): string {
		return this._className;
	}

	get skills(): readonly number[] {
		return this._skills;
	}

	get equips(): readonly (EquipItem | null)[] {
		return this._equips;
	}

	gainHp(amount: number): void {
		this.hp += amount;
	}

	gainSp(amount: number): void {
		this.sp += amount;
	}

	gainPot(amount: number): void {
		this._pot = Math.max(0, this._pot + amount);
	}

	learnSkill(skillId: number): void {
		if (!this._skills.includes(skillId)) {
			this._skills.push(skillId);
		}
	}

	forgetSkill(skillId: number): void {
		const index = this._skills.indexOf(skillId);
		if (index >= 0) {
			this._skills.splice(index, 1);
		}
	}

	get atk(): number {
		return this._atk + this.equipParam("atk");
	}

	get def(): number {
		return this._pdef + this.equipParam("def");
	}

	get spi(): number {
		return this._mdef + this.equipParam("spi");
	}

	get agi(): number {
		return this._agi + this.equipParam("agi");
	}

	gainExp(amount: number): void {
		this._exp = Math.max(0, Math.min(this._exp + amount, MAX_EXP));
		while (
			this._level < this._finalLevel &&
			this._exp >= this.expForLevel(this._level + 1)
		) {
			this.levelUp();
		}
	}

	expForLevel(level: number): number {
		if (level <= 1) return 0;
		return Math.floor(
			this._expBasis * (level - 1) ** (1 + this._expInflation / 200),
		);
	}

	levelUp(): void {
		if (this._level >= this._finalLevel) {
			return;
		}
		this._level += 1;
		this.refreshParams();
	}

	equip(slotIndex: number, item: EquipItem | null): void {
		if (slotIndex < 0 || slotIndex >= this._equips.length) {
			return;
		}
		this._equips[slotIndex] = item;
	}

	unequip(slotIndex: number): void {
		this.equip(slotIndex, null);
	}

	equipByType(type: "weapon" | "armor", item: EquipItem | null): void {
		const slotIndex = type === "weapon" ? 0 : 1;
		this.equip(slotIndex, item);
	}

	isEquipped(itemId: number): boolean {
		return this._equips.some((item) => item?.id === itemId);
	}

	toJSON(): unknown {
		return {
			id: this.id,
			level: this._level,
			exp: this._exp,
			pot: this._pot,
			hp: this._hp,
			sp: this._sp,
			equips: this._equips,
			skills: [...this._skills],
			states: this._states.map((s) => ({ ...s })),
		};
	}

	restore(data: unknown): void {
		const record = data as Record<string, unknown>;
		this._level = (record.level as number) ?? this._level;
		this._exp = (record.exp as number) ?? this._exp;
		this._pot = (record.pot as number) ?? this._pot;
		this._equips.splice(
			0,
			this._equips.length,
			...((record.equips as (EquipItem | null)[] | undefined) ?? []),
		);
		this._skills.splice(
			0,
			this._skills.length,
			...((record.skills as number[] | undefined) ?? []),
		);
		this._states = ((record.states as BattlerState[] | undefined) ?? []).map(
			(s) => ({ ...s }),
		);
		this.refreshParams();
		this._hp = (record.hp as number) ?? this._maxhp;
		this._sp = (record.sp as number) ?? this._maxsp;
	}

	private refreshParams(): void {
		const row = this._parameters[this._level] ??
			this._parameters[1] ??
			this._parameters[0] ?? [0, 0, 0, 0, 0, 0];

		this._maxhp = row[0] ?? 0;
		this._maxsp = row[1] ?? 0;
		this._pdef = row[3] ?? 0;
		this._mdef = row[4] ?? 0;
		this._agi = row[5] ?? 0;

		// The placeholder actor data has a flat attack column, so a small per-level
		// growth is added to ensure leveling up actually raises attack power.
		this._atk = (row[2] ?? 0) + (this._level - 1);
	}

	private equipParam(key: keyof EquipItem): number {
		return this._equips.reduce(
			(sum, item) => sum + (Number(item?.[key]) || 0),
			0,
		);
	}
}
