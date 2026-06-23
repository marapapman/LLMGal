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
	bon_plus?: number;
	fac_plus?: number;
	dex_plus?: number;
	type?: number;
}

export interface KungfuProgress {
	id: number;
	level: number;
	points: number;
	equipped: boolean;
}

export type KungfuTeachingTuple = readonly [number, number];
export type MarryCrc = readonly [string, number, number, number];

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
	gender?: number;
	base_str?: number;
	base_agi?: number;
	base_int?: number;
	base_bon?: number;
	base_fac?: number;
	base_luc?: number;
	mp?: number;
	maxmp?: number;
	skills?: number[];
}

const MAX_EXP = 4_294_967_295;
const MAX_POT = 4_294_967_295;
const MAX_KUNGFU_LEVEL = 255;
const MAX_KUNGFU_COUNT = 20;

function parseNonNegativeInteger(value: unknown): number | null {
	const number = Number(value);
	if (!Number.isFinite(number)) {
		return null;
	}
	return Math.max(0, Math.floor(number));
}

function parseBoolean(value: unknown): boolean | null {
	if (typeof value === "boolean") {
		return value;
	}
	return null;
}

function boundedMeditationResource(value: unknown, maximum: number): number {
	const number = Number(value);
	if (!Number.isFinite(number)) {
		return 0;
	}
	const cap = Math.max(1, Math.min(Math.floor(maximum) * 2, 65535));
	return Math.max(0, Math.min(Math.floor(number), cap));
}

function normalizeKungfuTeachingList(value: unknown): KungfuTeachingTuple[] {
	if (!Array.isArray(value)) {
		return [];
	}
	return value
		.map((entry) => {
			if (!Array.isArray(entry) || entry.length < 2) {
				return null;
			}
			const kungfuId = parseNonNegativeInteger(entry[0]);
			const maxLevel = parseNonNegativeInteger(entry[1]);
			if (kungfuId == null || maxLevel == null) {
				return null;
			}
			return [kungfuId, maxLevel] as const;
		})
		.filter((entry): entry is KungfuTeachingTuple => entry != null);
}

function normalizeMarryCrc(value: unknown): MarryCrc | null {
	if (!Array.isArray(value) || value.length < 4) {
		return null;
	}
	const partnerCrc = parseNonNegativeInteger(value[1]);
	const nameCrc = parseNonNegativeInteger(value[2]);
	const key = parseNonNegativeInteger(value[3]);
	if (partnerCrc == null || nameCrc == null || key == null) {
		return null;
	}
	return [String(value[0] ?? ""), partnerCrc, nameCrc, key] as const;
}

export class Game_Actor extends Game_Battler {
	readonly id: number;
	name: string;
	readonly characterName: string;
	classId: number;
	teacherId: number;
	gender: number;
	age = 14;
	marry = 0;
	marryName = "";
	marryCrc: MarryCrc | null = null;
	morals = 128;
	fpPlus = 0;
	mpPlus = 0;
	killNum = 0;
	badmanKill = 0;
	taskKill = 0;
	tanId = 0;
	swordBattle = false;
	haveNewHome = false;
	roomLevel = 0;
	swordType = -1;
	inputName = false;
	swordName = "";
	swordTimes = 0;
	sword1 = 0;
	sword2 = 0;
	sword3 = 0;
	dance = 100;
	ball = 100;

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
	private readonly _kungfuList: KungfuProgress[] = [];
	private readonly _coupleKungfuList: KungfuTeachingTuple[] = [];
	private readonly _killList: number[] = [];
	private _parryKungfuId = 0;

	private _level: number;
	private _exp: number;
	private _pot = 0;
	private _baseStr = 20;
	private _baseAgi = 20;
	private _baseInt = 20;
	private _baseBon = 20;
	private _baseFace = 20;
	private _baseLuck = 20;
	private _maxspBonus = 0;
	private _mp = 0;
	private _maxmp = 0;

	constructor(actorData: ActorData, coreData?: unknown) {
		const init: BattlerInit = {};
		super(init);
		void coreData;

		this.id = actorData.id ?? 0;
		this.name = actorData.name ?? "";
		this.characterName = actorData.character_name ?? "";
		// The exported RPG::Actor template has class_id=1, but Ruby Game_Actor
		// starts the playable character as classless at runtime.
		this.classId = 0;
		this.teacherId = 0;
		this.gender = actorData.gender ?? 0;
		this._baseStr = actorData.base_str ?? this._baseStr;
		this._baseAgi = actorData.base_agi ?? this._baseAgi;
		this._baseInt = actorData.base_int ?? this._baseInt;
		this._baseBon = actorData.base_bon ?? this._baseBon;
		this._baseFace = actorData.base_fac ?? this._baseFace;
		this._baseLuck = actorData.base_luc ?? this._baseLuck;
		this._maxmp = actorData.maxmp ?? this._maxmp;
		this._mp = actorData.mp ?? this._maxmp;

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

	get baseStr(): number {
		return this._baseStr;
	}

	get baseAgi(): number {
		return this._baseAgi;
	}

	get baseInt(): number {
		return this._baseInt;
	}

	get baseBon(): number {
		return this._baseBon;
	}

	get fp_plus(): number {
		return this.fpPlus;
	}

	set fp_plus(value: number) {
		this.fpPlus = parseNonNegativeInteger(value) ?? 0;
	}

	get mp_plus(): number {
		return this.mpPlus;
	}

	set mp_plus(value: number) {
		this.mpPlus = parseNonNegativeInteger(value) ?? 0;
	}

	get baseFace(): number {
		return this._baseFace;
	}

	get strength(): number {
		return this.ability(this._baseStr, 2, "str_plus");
	}

	get naturalAgi(): number {
		return this.ability(this._baseAgi, 9, "agi_plus");
	}

	get intelligence(): number {
		return this.ability(this._baseInt, 11, "int_plus");
	}

	get bon(): number {
		return this.ability(this._baseBon, 1, "bon_plus");
	}

	get face(): number {
		return this.ability(this._baseFace, 22, "fac_plus");
	}

	get luck(): number {
		return Math.min(this._baseLuck, 250);
	}

	get maxhp(): number {
		return this._maxhp;
	}

	get maxsp(): number {
		return this._maxsp;
	}

	get maxmp(): number {
		return this._maxmp;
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

	get mp(): number {
		return this._mp;
	}

	set mp(value: number) {
		this._mp = Math.max(0, Math.min(value, this._maxmp));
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

	get kungfuList(): readonly KungfuProgress[] {
		return this._kungfuList;
	}

	get parryKungfuId(): number {
		return this._parryKungfuId;
	}

	get coupleKungfuList(): readonly KungfuTeachingTuple[] {
		return this._coupleKungfuList;
	}

	get killList(): readonly number[] {
		return this._killList;
	}

	recordNpcKill(npcId: number): void {
		if (npcId <= 0) {
			return;
		}
		this.killNum += 1;
		if (!this._killList.includes(npcId)) {
			this._killList.push(npcId);
		}
	}

	gainHp(amount: number): void {
		this.hp += amount;
	}

	gainSp(amount: number): void {
		this.sp += amount;
	}

	setSpForMeditation(value: number): void {
		this._sp = boundedMeditationResource(value, this._maxsp);
	}

	gainMaxSp(amount: number): void {
		const value = Math.floor(amount);
		if (!Number.isFinite(value) || value === 0) {
			return;
		}
		this._maxspBonus = Math.max(0, this._maxspBonus + value);
		this._maxsp = Math.max(0, this._maxsp + value);
		this._sp = Math.max(0, Math.min(this._sp + Math.max(0, value), this._maxsp));
	}

	gainMaxMp(amount: number): void {
		const value = Math.floor(amount);
		if (!Number.isFinite(value) || value === 0) {
			return;
		}
		this._maxmp = Math.max(0, this._maxmp + value);
		this._mp = Math.max(0, Math.min(this._mp + Math.max(0, value), this._maxmp));
	}

	setMpForMeditation(value: number): void {
		this._mp = boundedMeditationResource(value, this._maxmp);
	}

	gainPot(amount: number): void {
		this._pot = Math.max(0, Math.min(this._pot + amount, MAX_POT));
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

	raiseKungfuLevels(amount: number): void {
		const value = Math.max(0, Math.floor(amount));
		if (value === 0) {
			return;
		}
		for (const entry of this._kungfuList) {
			entry.level = Math.min(MAX_KUNGFU_LEVEL, entry.level + value);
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

	getKungfuIndex(kungfuId: number): number {
		return this._kungfuList.findIndex((entry) => entry.id === kungfuId);
	}

	getKungfuLevel(kungfuId: number): number {
		return this._kungfuList.find((entry) => entry.id === kungfuId)?.level ?? 0;
	}

	fullKungfuList(): boolean {
		return this._kungfuList.length >= MAX_KUNGFU_COUNT;
	}

	kungfuListSpace(): number {
		return Math.max(0, MAX_KUNGFU_COUNT - this._kungfuList.length);
	}

	checkKungfuExp(kungfuId: number): boolean {
		const level = this.getKungfuLevel(kungfuId);
		return this._exp >= Math.floor(level ** 3 / 10);
	}

	learnKungfu(kungfuId: number, level = 0, points = 0): KungfuProgress | null {
		if (kungfuId <= 0) {
			return null;
		}
		const existing = this._kungfuList.find((entry) => entry.id === kungfuId);
		if (existing) {
			return existing;
		}
		if (this.fullKungfuList()) {
			return null;
		}
		const entry: KungfuProgress = {
			id: kungfuId,
			level: Math.max(0, Math.min(Math.floor(level), MAX_KUNGFU_LEVEL)),
			points: Math.max(0, Math.floor(points)),
			equipped: false,
		};
		this._kungfuList.push(entry);
		return entry;
	}

	addKungfuProgress(kungfuId: number, points: number): {
		entry: KungfuProgress;
		leveledUp: boolean;
		required: number;
	} | null {
		const entry = this.learnKungfu(kungfuId);
		if (!entry) {
			return null;
		}
		const required = (entry.level + 1) ** 2;
		entry.points = Math.max(0, entry.points + Math.max(0, Math.floor(points)));
		if (entry.points >= required && entry.level < MAX_KUNGFU_LEVEL) {
			entry.points = 0;
			entry.level += 1;
			return { entry, leveledUp: true, required };
		}
		return { entry, leveledUp: false, required };
	}

	setKungfuEquipped(kungfuId: number, equipped: boolean): void {
		const entry = this._kungfuList.find((item) => item.id === kungfuId);
		if (entry) {
			entry.equipped = equipped;
			if (!equipped && this._parryKungfuId === entry.id) {
				this._parryKungfuId = 0;
			}
		}
	}

	setParryKungfu(kungfuId: number): void {
		const id = parseNonNegativeInteger(kungfuId) ?? 0;
		this._parryKungfuId = this._kungfuList.some((entry) => entry.id === id)
			? id
			: 0;
	}

	setCoupleKungfuList(value: unknown): void {
		this._coupleKungfuList.splice(
			0,
			this._coupleKungfuList.length,
			...normalizeKungfuTeachingList(value),
		);
	}

	toJSON(): unknown {
		return {
			id: this.id,
			classId: this.classId,
			teacherId: this.teacherId,
			gender: this.gender,
			age: this.age,
			marry: this.marry,
			marryName: this.marryName,
			marryCrc: this.marryCrc == null ? null : [...this.marryCrc],
			morals: this.morals,
			fpPlus: this.fpPlus,
			mpPlus: this.mpPlus,
			killNum: this.killNum,
			badmanKill: this.badmanKill,
			taskKill: this.taskKill,
			tanId: this.tanId,
			swordBattle: this.swordBattle,
			haveNewHome: this.haveNewHome,
			roomLevel: this.roomLevel,
			swordType: this.swordType,
			inputName: this.inputName,
			swordName: this.swordName,
			swordTimes: this.swordTimes,
			sword1: this.sword1,
			sword2: this.sword2,
			sword3: this.sword3,
			dance: this.dance,
			ball: this.ball,
			killList: [...this._killList],
			level: this._level,
			exp: this._exp,
			pot: this._pot,
			baseStr: this._baseStr,
			baseAgi: this._baseAgi,
			baseInt: this._baseInt,
			baseBon: this._baseBon,
			baseFace: this._baseFace,
			baseLuck: this._baseLuck,
			maxspBonus: this._maxspBonus,
			mp: this._mp,
			maxmp: this._maxmp,
			hp: this._hp,
			sp: this._sp,
			equips: this._equips,
			skills: [...this._skills],
			kungfuList: this._kungfuList.map((entry) => ({ ...entry })),
			parryKungfuId: this._parryKungfuId,
			coupleKungfuList: this._coupleKungfuList.map((entry) => [...entry]),
			states: this._states.map((s) => ({ ...s })),
		};
	}

	restore(data: unknown): void {
		const record = data as Record<string, unknown>;
		const classId = Number(record.classId ?? record.class_id);
		if (Number.isFinite(classId)) {
			this.classId = Math.max(0, Math.floor(classId));
		}
		const teacherId = Number(record.teacherId ?? record.teacher_id);
		if (Number.isFinite(teacherId)) {
			this.teacherId = Math.max(0, Math.floor(teacherId));
		}
		const gender = Number(record.gender);
		if (Number.isFinite(gender)) {
			this.gender = Math.max(0, Math.floor(gender));
		}
		this.age = parseNonNegativeInteger(record.age) ?? this.age;
		this.marry = parseNonNegativeInteger(record.marry) ?? this.marry;
		const marryName = record.marryName ?? record.marry_name;
		if (typeof marryName === "string") {
			this.marryName = marryName;
		}
		const marryCrc = record.marryCrc ?? record.marry_crc;
		if (marryCrc === null) {
			this.marryCrc = null;
		} else {
			this.marryCrc = normalizeMarryCrc(marryCrc) ?? this.marryCrc;
		}
		const morals = Number(record.morals);
		if (Number.isFinite(morals)) {
			this.morals = Math.floor(morals);
		}
		this.fpPlus =
			parseNonNegativeInteger(record.fpPlus ?? record.fp_plus) ??
			this.fpPlus;
		this.mpPlus =
			parseNonNegativeInteger(record.mpPlus ?? record.mp_plus) ??
			this.mpPlus;
		this.killNum = parseNonNegativeInteger(record.killNum ?? record.kill_num) ?? this.killNum;
		this.badmanKill =
			parseNonNegativeInteger(record.badmanKill ?? record.badman_kill) ??
			this.badmanKill;
		this.taskKill =
			parseNonNegativeInteger(record.taskKill ?? record.task_kill) ??
			this.taskKill;
		this.tanId =
			parseNonNegativeInteger(record.tanId ?? record.tan_id) ??
			this.tanId;
		this.swordBattle =
			parseBoolean(record.swordBattle ?? record.sword_battle) ??
			this.swordBattle;
		this.haveNewHome =
			parseBoolean(record.haveNewHome ?? record.have_new_home) ??
			this.haveNewHome;
		this.roomLevel =
			parseNonNegativeInteger(record.roomLevel ?? record.room_level) ??
			this.roomLevel;
		const swordType = Number(record.swordType ?? record.sword_type);
		if (Number.isFinite(swordType)) {
			this.swordType = Math.max(-1, Math.floor(swordType));
		}
		this.inputName =
			parseBoolean(record.inputName ?? record.input_name) ??
			this.inputName;
		if (typeof (record.swordName ?? record.sword_name) === "string") {
			this.swordName = String(record.swordName ?? record.sword_name);
		}
		this.swordTimes =
			parseNonNegativeInteger(record.swordTimes ?? record.sword_times) ??
			this.swordTimes;
		this.sword1 = parseNonNegativeInteger(record.sword1) ?? this.sword1;
		this.sword2 = parseNonNegativeInteger(record.sword2) ?? this.sword2;
		this.sword3 = parseNonNegativeInteger(record.sword3) ?? this.sword3;
		this.dance = parseNonNegativeInteger(record.dance) ?? this.dance;
		this.ball = parseNonNegativeInteger(record.ball) ?? this.ball;
		this._killList.splice(
			0,
			this._killList.length,
			...((record.killList as number[] | undefined) ?? (record.kill_list as number[] | undefined) ?? [])
				.map((id) => parseNonNegativeInteger(id))
				.filter((id): id is number => id != null && id > 0),
		);
		this._level = (record.level as number) ?? this._level;
		this._exp = (record.exp as number) ?? this._exp;
		this._pot = (record.pot as number) ?? this._pot;
		this._baseStr =
			parseNonNegativeInteger(record.baseStr ?? record.base_str) ??
			this._baseStr;
		this._baseAgi =
			parseNonNegativeInteger(record.baseAgi ?? record.base_agi) ??
			this._baseAgi;
		this._baseInt =
			parseNonNegativeInteger(record.baseInt ?? record.base_int) ??
			this._baseInt;
		this._baseBon =
			parseNonNegativeInteger(record.baseBon ?? record.base_bon) ??
			this._baseBon;
		this._baseFace =
			parseNonNegativeInteger(record.baseFace ?? record.base_fac) ??
			this._baseFace;
		this._baseLuck =
			parseNonNegativeInteger(record.baseLuck ?? record.base_luc) ??
			this._baseLuck;
		this._maxspBonus =
			parseNonNegativeInteger(record.maxspBonus ?? record.maxsp_bonus) ??
			this._maxspBonus;
		this._maxmp =
			parseNonNegativeInteger(record.maxmp ?? record.max_mp) ??
			this._maxmp;
		if (Array.isArray(record.equips)) {
			const equips = record.equips
				.slice(0, this._equips.length)
				.map((item) => item ?? null) as (EquipItem | null)[];
			while (equips.length < this._equips.length) {
				equips.push(null);
			}
			this._equips.splice(0, this._equips.length, ...equips);
		}
		this._skills.splice(
			0,
			this._skills.length,
			...((record.skills as number[] | undefined) ?? []),
		);
		this._kungfuList.splice(
			0,
			this._kungfuList.length,
			...((record.kungfuList as KungfuProgress[] | undefined) ?? []).map(
				(entry) => ({
					id: entry.id,
					level: Math.max(0, Math.min(entry.level, MAX_KUNGFU_LEVEL)),
					points: Math.max(0, entry.points),
					equipped: entry.equipped,
				}),
			),
		);
		const skillUse = record.skillUse ?? record.skill_use;
		const restoredParryId = parseNonNegativeInteger(
			record.parryKungfuId ??
				record.parry_kungfu_id ??
				(Array.isArray(skillUse) ? skillUse[4] : undefined),
		);
		this.setParryKungfu(restoredParryId ?? 0);
		this.setCoupleKungfuList(record.coupleKungfuList ?? record.couple_kf_list);
		this._states = ((record.states as BattlerState[] | undefined) ?? []).map(
			(s) => ({ ...s }),
		);
		this.refreshParams();
		this._hp = (record.hp as number) ?? this._maxhp;
		this._sp = (record.sp as number) ?? this._maxsp;
		this._mp = Math.max(0, Math.min(
			parseNonNegativeInteger(record.mp) ?? this._maxmp,
			this._maxmp,
		));
	}

	private refreshParams(): void {
		const row = this._parameters[this._level] ??
			this._parameters[1] ??
			this._parameters[0] ?? [0, 0, 0, 0, 0, 0];

		this._maxhp = row[0] ?? 0;
		this._maxsp = (row[1] ?? 0) + this._maxspBonus;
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

	private ability(baseValue: number, kungfuId: number, equipKey: keyof EquipItem): number {
		return Math.min(
			255,
			baseValue +
				Math.floor(this.getKungfuLevel(kungfuId) / 10) +
				this.equipParam(equipKey),
		);
	}
}
