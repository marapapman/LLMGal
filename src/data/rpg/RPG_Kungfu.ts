export type KungfuType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type KungfuAttackWord = readonly [
	number,
	string,
	number,
	number,
	number,
	number,
	number,
	number,
];

export interface RPG_KungfuData {
	__class?: string;
	id?: number;
	name?: string;
	type?: number;
	skill?: unknown[];
	atk_word?: unknown[] | null;
	def_word?: unknown[] | null;
}

function parseNumber(value: unknown, fallback = 0): number {
	const number = Number(value);
	return Number.isFinite(number) ? number : fallback;
}

function parseKungfuType(value: unknown): KungfuType | 0 {
	const type = parseNumber(value);
	return type >= 1 && type <= 11 ? (type as KungfuType) : 0;
}

function parseSkillList(value: unknown): number[] {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.map((entry) => parseNumber(entry));
}

function parseAttackWord(value: unknown): KungfuAttackWord | null {
	if (!Array.isArray(value) || value.length < 8) {
		return null;
	}
	return [
		parseNumber(value[0]),
		String(value[1] ?? ""),
		parseNumber(value[2]),
		parseNumber(value[3]),
		parseNumber(value[4]),
		parseNumber(value[5]),
		parseNumber(value[6]),
		parseNumber(value[7]),
	];
}

export class RPG_Kungfu {
	readonly id: number;
	readonly name: string;
	readonly type: KungfuType | 0;
	readonly skill: readonly number[];
	readonly attackWords: readonly KungfuAttackWord[];
	readonly defenseWords: readonly string[];

	constructor(data: RPG_KungfuData = {}) {
		this.id = data.id ?? 0;
		this.name = data.name ?? "";
		this.type = parseKungfuType(data.type);
		this.skill = parseSkillList(data.skill);
		this.attackWords = (data.atk_word ?? [])
			.map((entry) => parseAttackWord(entry))
			.filter((entry): entry is KungfuAttackWord => entry != null);
		this.defenseWords = Array.isArray(data.def_word)
			? data.def_word.map((entry) => String(entry ?? ""))
			: [];
	}

	get specialSkillIds(): number[] {
		return this.skill.filter((id) => id > 0);
	}
}
