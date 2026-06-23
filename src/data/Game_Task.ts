import type { Game_Actor } from "./Game_Actor";
import type { Game_Party } from "./Game_Party";
import {
	RPG_Task,
	type QuestTuple,
	type TaskTargetTuple,
	type TaskTargetType,
} from "./rpg/RPG_Task";
import itemsJson from "../../public/data/Items.json";
import weaponsJson from "../../public/data/Weapons.json";
import armorsJson from "../../public/data/Armors.json";
import enemiesJson from "../../public/data/Enemies.json";
import gmudTextJson from "../../public/data/GmudText.json";
import type { MapEventData } from "./map/Game_Map";

type TaskKind = 1 | 2 | 3;
type Rng = () => number;
type Clock = () => number;

interface NamedData {
	name?: string;
	can_add?: boolean;
}

interface BadmanRuntimeTarget {
	badMan?: MapEventData | null;
	badmanPlace?: number;
}

interface GmudTextNameData {
	bad_name1?: unknown;
	bad_name2?: unknown;
}

interface WantedClassData {
	weaponId: number;
	skillUse: number[];
	skillCount: number;
	skillIds: number[];
}

export interface WantedEnemyData extends Record<string, unknown> {
	id: number;
	name: string;
	gender: number;
	exp: number;
	hp: number;
	maxhp: number;
	maxsp: number;
	atk: number;
	pdef: number;
	mdef: number;
	agi: number;
	morals: number;
	full_hp: number;
	weapon_id: number;
	skill_use: number[];
	skill_count: number;
	skill_list: Array<readonly [number, number]>;
}

export interface RewardResult {
	exp: number;
	pot: number;
	money: number;
	showExp: boolean;
	showPot: boolean;
	showMoney: boolean;
}

export interface GameTaskOptions {
	rng?: Rng;
	now?: Clock;
	fastMode?: boolean;
	intelligence?: number;
	luck?: number;
}

export interface GameTaskState {
	freeWork?: number;
	killId?: number;
	killName?: string;
	killTime?: number;
	killReward?: number;
	visitId?: number;
	visitName?: string;
	visitTime?: number;
	visitReward?: number;
	findType?: TaskTargetType;
	findId?: number;
	findName?: string;
	findTime?: number;
	findReward?: number;
	finishFlag?: boolean;
	wantedCount?: number;
	wantedTurn?: number;
	wantedTime?: number;
	wantedReward?: number;
	wantedName?: string;
	wantedData?: unknown;
	wantedEventData?: unknown;
	wantedPlace?: number;
	guReward?: number;
	stoneStart?: boolean;
	stoneTime?: number;
	killedNpcIds?: number[];
}

const DEFAULT_WANTED_COOLDOWN = 300;
const DEFAULT_STONE_COOLDOWN = 180;
const TASK_REWARD_GRACE_SECONDS = 1200;

function defaultNow(): number {
	const performanceNow = globalThis.performance?.now?.();
	if (Number.isFinite(performanceNow)) {
		return Math.floor(performanceNow / 1000);
	}
	return Math.floor(Date.now() / 1000);
}

function clampRandom(value: number): number {
	if (!Number.isFinite(value)) {
		return 0;
	}
	return Math.max(0, Math.min(value, 0.999999999));
}

function dataName(
	type: TaskTargetType,
	id: number,
): string {
	let data: NamedData | undefined;
	switch (type) {
		case 0:
			data = enemiesJson[id] as NamedData | undefined;
			break;
		case 1:
			data = itemsJson[id] as NamedData | undefined;
			break;
		case 2:
			data = weaponsJson[id] as NamedData | undefined;
			break;
		case 3:
			data = armorsJson[id] as NamedData | undefined;
			break;
	}
	return data?.name ?? "";
}

function itemCanStack(itemId: number): boolean {
	const data = itemsJson[itemId] as NamedData | undefined;
	return data?.can_add ?? true;
}

function textList(value: unknown, fallback: string[]): string[] {
	if (!Array.isArray(value)) {
		return fallback;
	}
	const result = value.map((entry) => String(entry ?? "")).filter((entry) => entry.length > 0);
	return result.length > 0 ? result : fallback;
}

function parseWantedClassData(value: unknown): WantedClassData {
	if (!Array.isArray(value)) {
		return {
			weaponId: 0,
			skillUse: [0, 0, 0, 0, 0, 0],
			skillCount: 0,
			skillIds: [],
		};
	}
	const numbers = value.map((entry) => Number(entry));
	const skillIds = Array.isArray(value[8])
		? value[8]
			.map((entry) => Number(entry))
			.filter((entry) => Number.isFinite(entry) && entry > 0)
			.map((entry) => Math.floor(entry))
		: [];
	return {
		weaponId: Number.isFinite(numbers[0]) ? Math.floor(numbers[0]) : 0,
		skillUse: [1, 2, 3, 4, 5, 6].map((index) =>
			Number.isFinite(numbers[index]) ? Math.floor(numbers[index]) : 0,
		),
		skillCount: Number.isFinite(numbers[7]) ? Math.max(0, Math.floor(numbers[7])) : 0,
		skillIds,
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value != null;
}

function isMapEventData(value: unknown): value is MapEventData {
	return isRecord(value) &&
		Number.isFinite(Number(value.id)) &&
		typeof value.name === "string" &&
		Number.isFinite(Number(value.x)) &&
		Number.isFinite(Number(value.y)) &&
		Array.isArray(value.pages);
}

function coordinateList(value: unknown): Array<readonly [number, number]> {
	if (!Array.isArray(value)) {
		return [];
	}
	return value
		.map((entry) => {
			if (!Array.isArray(entry) || entry.length < 2) {
				return null;
			}
			const x = Number(entry[0]);
			const y = Number(entry[1]);
			if (!Number.isFinite(x) || !Number.isFinite(y)) {
				return null;
			}
			return [Math.floor(x), Math.floor(y)] as const;
		})
		.filter((entry): entry is readonly [number, number] => entry != null);
}

function currentPlayerPosition(): { x: number; y: number } | null {
	const player = (globalThis as {
		__game_player?: { x?: unknown; y?: unknown };
	}).__game_player;
	const x = Number(player?.x);
	const y = Number(player?.y);
	if (!Number.isFinite(x) || !Number.isFinite(y)) {
		return null;
	}
	return { x: Math.floor(x), y: Math.floor(y) };
}

function makeBadmanEvent(name: string, x: number, y: number, gender: number): MapEventData {
	return {
		id: 0,
		name,
		x,
		y,
		pages: [
			{
				condition: {
					switch1_valid: false,
					switch1_id: 0,
					switch2_valid: false,
					switch2_id: 0,
					variable_valid: false,
					variable_id: 0,
					variable_value: 0,
					self_switch_valid: false,
					self_switch_ch: "",
				},
				graphic: {
					tile_id: 0,
					character_name: gender === 0 ? "Bad_Man" : "Bad_Woman",
					character_hue: 0,
					direction: 2,
					pattern: 0,
					opacity: 255,
					blend_type: 0,
				},
				move_type: 0,
				move_speed: 3,
				move_frequency: 3,
				move_route: {
					list: [{ code: 0, parameters: [] }],
					repeat: true,
					skippable: false,
				},
				walk_anime: true,
				step_anime: false,
				direction_fix: false,
				through: false,
				always_on_top: false,
				trigger: 0,
				list: [
					{
						code: 355,
						indent: 0,
						parameters: ["$scene=Scene_Event.new(0,198)"],
					},
					{ code: 0, indent: 0, parameters: [] },
				],
			},
		],
	};
}

export class Game_Task {
	private readonly _actor: Game_Actor;
	private readonly _party: Game_Party;
	private readonly _tasks: RPG_Task;
	private readonly _rng: Rng;
	private readonly _now: Clock;
	private readonly _fastMode: boolean;
	private readonly _intelligence: number;
	private readonly _luck: number;
	private readonly _killedNpcIds = new Set<number>();

	public freeWork = 0;
	public killId = 0;
	public killName = "";
	public killTime = 0;
	public killReward = 0;
	public visitId = 0;
	public visitName = "";
	public visitTime = 0;
	public visitReward = 0;
	public findType: TaskTargetType = 0;
	public findId = 0;
	public findName = "";
	public findTime = 0;
	public findReward = 0;
	public finishFlag = false;
	public wantedCount = 0;
	public wantedTurn = 1;
	public wantedTime = 0;
	public wantedReward = 0;
	public wantedName = "";
	public wantedData: unknown = null;
	public wantedEventData: MapEventData | null = null;
	public wantedPlace = 0;
	public guReward = 0;
	public stoneStart = false;
	public stoneTime = 0;

	constructor(
		actor: Game_Actor,
		party: Game_Party,
		tasks: RPG_Task = new RPG_Task(),
		options: GameTaskOptions = {},
	) {
		this._actor = actor;
		this._party = party;
		this._tasks = tasks;
		this._rng = options.rng ?? Math.random;
		this._now = options.now ?? defaultNow;
		this._fastMode = options.fastMode ?? false;
		this._intelligence = options.intelligence ?? 0;
		this._luck = options.luck ?? 0;
		this.wantedTime = this._now() - DEFAULT_WANTED_COOLDOWN;
		this.stoneTime = this._now() - DEFAULT_STONE_COOLDOWN;
	}

	get killedNpcIds(): readonly number[] {
		return [...this._killedNpcIds];
	}

	gainExp(amount: number): void {
		this._actor.gainExp(Math.max(0, Math.floor(amount)));
	}

	gainPot(amount: number): void {
		this._actor.gainPot(Math.max(0, Math.floor(amount)));
	}

	giveWork(): number {
		this.freeWork = this._randomInt(3) + 1;
		return this.freeWork;
	}

	checkWorkHp(): boolean {
		const cost = 20 + 10 * this.freeWork;
		if (this._actor.hp > cost) {
			this._actor.gainHp(-cost);
			return true;
		}
		this.freeWork = 0;
		return false;
	}

	setStone(): void {
		this.stoneStart = true;
		this._party.gainItem(29, 1);
		this.stoneTime = this._now();
	}

	finishStone(): RewardResult {
		this._party.loseItem(29, 1);
		this.stoneStart = false;
		let exp = Math.floor(this._actor.exp / 1500) + 40;
		let pot = Math.floor(exp / 2);
		if (this._fastMode) {
			exp *= 3;
			pot *= 3;
		}
		return this.giveReward(exp, pot, -1);
	}

	makeTaskList(type: TaskKind): TaskTargetTuple[] {
		if (type === 2) {
			return [...this._tasks.findList];
		}
		return this._tasks.npcList.filter(
			(target) => !this._killedNpcIds.has(target[1]),
		);
	}

	markNpcKilled(npcId: number): void {
		this._killedNpcIds.add(npcId);
	}

	setBadman(runtime?: BadmanRuntimeTarget): WantedEnemyData | null {
		if (this._tasks.badMap.length === 0) {
			return null;
		}
		const placeIndex = this._randomInt(this._tasks.badMap.length);
		this.wantedPlace = this._tasks.badMap[placeIndex] ?? 0;
		this.wantedTime = this._now();

		const textData = gmudTextJson as GmudTextNameData;
		const familyNames = textList(textData.bad_name1, [
			"赵",
			"钱",
			"孙",
			"李",
			"周",
			"吴",
			"郑",
			"王",
		]);
		const givenNames = textList(textData.bad_name2, [
			"梅",
			"竹",
			"兰",
			"菊",
			"英",
			"雄",
			"豪",
			"杰",
		]);
		const familyName = familyNames[this._randomInt(familyNames.length)] ?? familyNames[0] ?? "";
		const givenNameIndex = this._randomInt(givenNames.length);
		const givenName = givenNames[givenNameIndex] ?? givenNames[0] ?? "";
		const gender = givenNameIndex > 3 ? 0 : 1;
		this.wantedName = `${familyName}${givenName}`;

		this.wantedCount += 1;
		if (this.wantedCount > 10) {
			this.wantedTurn += 1;
			this.wantedCount = 1;
		}
		this.wantedReward = (80 + this._randomInt(80)) *
			(this.wantedCount + this.wantedTurn - 1);
		if (this._fastMode) {
			const minLevel = Math.max(1, Math.floor(this._actorMinKungfuLevel() / 3 * 2));
			const rewardN = this._randomInt(minLevel) + this._randomInt(this._luck);
			this.wantedReward *= 200 + (rewardN * 100) / 250;
			this.wantedReward = Math.floor(this.wantedReward / 100);
		}

		const classId = this._randomInt(8) + 1;
		const classData = parseWantedClassData(this._tasks.badData[classId]);
		if (classId === 8) {
			classData.skillUse[5] = this._randomInt(3) + 52;
		}
		const percent = Math.min(70 + 5 * this.wantedCount + 5 * this.wantedTurn, 125);
		const maxhp = Math.max(1, Math.floor(this._actor.maxhp * percent / 100));
		const maxsp = Math.max(0, Math.floor(this._actor.maxsp * percent / 100));
		const level = Math.max(1, Math.floor(this._actorMaxKungfuLevel() * percent / 100));
		const template = enemiesJson[198] as Record<string, unknown> | undefined;
		const wantedData: WantedEnemyData = {
			...(template ?? {}),
			id: 198,
			name: this.wantedName,
			gender,
			exp: Math.floor(this._actor.exp * percent / 100),
			hp: maxhp,
			maxhp,
			sp: maxsp,
			maxsp,
			fp: maxsp,
			maxfp: maxsp,
			mp: classId === 8 ? maxsp : 0,
			maxmp: classId === 8 ? maxsp : 0,
			fp_plus: Math.floor(maxsp / 40),
			mp_plus: classId === 8 ? Math.floor(maxsp / 40) : 0,
			atk: this._actor.atk,
			pdef: this._actor.pdef,
			mdef: this._actor.mdef,
			agi: this._actor.agi,
			base_atk: this._actor.atk,
			base_def: this._actor.pdef,
			base_hit: this._actor.atk,
			base_eva: this._actor.agi,
			morals: 0,
			full_hp: maxhp,
			battler_name: gender === 0 ? "NPC_Tile_11" : "NPC_Tile_03",
			weapon_id: classData.weaponId,
			skill_use: classData.skillUse,
			skill_count: classData.skillCount,
			skill_list: classData.skillIds.map((id) => [id, level] as const),
		};
		const wantedEventData = this._createBadmanEvent(placeIndex, gender);
		this.wantedData = wantedData;
		this.wantedEventData = wantedEventData;
		if (runtime) {
			runtime.badmanPlace = this.wantedPlace;
			runtime.badMan = wantedEventData;
		}
		return wantedData;
	}

	clearWanted(runtime?: BadmanRuntimeTarget): void {
		this.wantedPlace = 0;
		this.wantedEventData = null;
		if (runtime) {
			runtime.badmanPlace = 0;
			runtime.badMan = null;
		}
	}

	syncBadmanRuntime(runtime?: BadmanRuntimeTarget): void {
		if (!runtime) {
			return;
		}
		if (this.wantedPlace <= 0) {
			runtime.badmanPlace = 0;
			runtime.badMan = null;
			return;
		}
		if (this.wantedEventData == null) {
			const placeIndex = Math.max(0, this._tasks.badMap.indexOf(this.wantedPlace));
			const gender = isRecord(this.wantedData)
				? Math.max(0, Math.floor(Number(this.wantedData.gender ?? 0)))
				: 0;
			this.wantedEventData = this._createBadmanEvent(placeIndex, gender);
		}
		runtime.badmanPlace = this.wantedPlace;
		runtime.badMan = this.wantedEventData;
	}

	wantedExpired(maxAgeSeconds = TASK_REWARD_GRACE_SECONDS): boolean {
		return this.wantedPlace > 0 && this._now() - this.wantedTime >= maxAgeSeconds;
	}

	wantedCooldownReady(cooldownSeconds = DEFAULT_WANTED_COOLDOWN): boolean {
		return this._now() - this.wantedTime >= cooldownSeconds;
	}

	setTask(type: TaskKind): string | null {
		const taskList = this.makeTaskList(type);
		const candidates = taskList.filter((target) => this._actor.exp >= target[2]);
		if (candidates.length === 0) {
			return null;
		}
		const index = this._randomInt(candidates.length);
		const target = candidates[index];
		const targetType = target[0];
		const targetId = target[1];
		const targetExp = target[2];
		const allowedTime = this._now() + (80 * index) / taskList.length + 35;
		const reward = this._calculateTaskReward(index, taskList.length, targetExp);
		const name = dataName(targetType, targetId);

		switch (type) {
			case 1:
				this.visitId = targetId;
				this.visitName = name;
				this.visitTime = allowedTime;
				this.visitReward = reward * 3;
				break;
			case 2:
				this.findType = targetType;
				this.findId = targetId;
				this.findName = name;
				this.findTime = allowedTime;
				this.findReward = reward * 3;
				break;
			case 3:
				this.killId = targetId;
				this.killName = name;
				this.killTime = allowedTime;
				this.killReward = reward * 3;
				break;
		}
		return name;
	}

	calLog10(number: number): number {
		let result = 0;
		let current = Math.floor(number / 10);
		while (current > 0) {
			current = Math.floor(current / 10);
			result += 1;
		}
		return result;
	}

	giveReward(exp: number, pot: number, money: number): RewardResult {
		const result = {
			exp: Math.max(0, Math.floor(exp)),
			pot: Math.max(0, Math.floor(pot)),
			money: Math.max(0, Math.floor(money)),
			showExp: exp >= 0,
			showPot: pot >= 0,
			showMoney: money >= 0,
		};
		this.gainExp(result.exp);
		this.gainPot(result.pot);
		this._party.gainGold(result.money);
		return result;
	}

	completeTask(type: TaskKind): number {
		const [deadline, reward] = this._taskDeadlineAndReward(type);
		this.guReward = this._now() - deadline >= TASK_REWARD_GRACE_SECONDS
			? 0
			: reward;
		this.finishFlag = true;
		return this.guReward;
	}

	taskReward(): RewardResult {
		this.finishFlag = false;
		if (this._randomInt(100) < 70) {
			return this.giveReward(this.guReward, -1, -1);
		}
		return this.giveReward(-1, Math.floor(this.guReward / 2), -1);
	}

	giveWantedReward(): RewardResult {
		return this.giveReward(this.wantedReward, Math.floor(this.wantedReward / 4), -1);
	}

	giveTanReward(): string {
		const tanId = this._actor.tanId;
		if (tanId === 9) {
			return this._tasks.tanFinish;
		}
		const text = this._tasks.tanReward[tanId] ?? "";
		switch (tanId) {
			case 1:
				this.gainExp(50000);
				break;
			case 2:
				this.gainExp(50000);
				this._party.gainGold(60000);
				break;
			case 3:
				this._actor.gainMaxSp(150);
				break;
			case 4:
				this._party.gainGold(60000);
				this._actor.gainMaxSp(200);
				break;
			case 5:
				this.gainExp(60000);
				this._actor.gainMaxSp(200);
				break;
			case 6:
				this._actor.raiseKungfuLevels(3);
				this._party.gainGold(60000);
				break;
			case 7:
				this._actor.raiseKungfuLevels(3);
				this.gainExp(60000);
				break;
			case 8:
				this._actor.raiseKungfuLevels(3);
				this._actor.gainMaxSp(200);
				break;
			default:
				return text;
		}
		this._actor.tanId += 1;
		return text;
	}

	checkQuest(quest: QuestTuple, inventoryFull = false): boolean {
		const [need, reward] = quest;
		const questType = need[0];
		const needType = need[1];
		const needId = need[2];
		const needCount = need[3];
		const rewardType = reward[0];
		const rewardId = reward[1];
		if (this._itemNumber(needType, needId) < needCount) {
			return false;
		}
		if (!inventoryFull) {
			return true;
		}
		if (questType === 1) {
			if (needType !== 1) {
				return true;
			}
			if (!itemCanStack(needId)) {
				return true;
			}
			return this._itemNumber(needType, needId) === needCount;
		}
		return rewardType === 1 &&
			itemCanStack(rewardId) &&
			this._itemNumber(1, rewardId) > 0;
	}

	toJSON(): GameTaskState {
		return {
			freeWork: this.freeWork,
			killId: this.killId,
			killName: this.killName,
			killTime: this.killTime,
			killReward: this.killReward,
			visitId: this.visitId,
			visitName: this.visitName,
			visitTime: this.visitTime,
			visitReward: this.visitReward,
			findType: this.findType,
			findId: this.findId,
			findName: this.findName,
			findTime: this.findTime,
			findReward: this.findReward,
			finishFlag: this.finishFlag,
			wantedCount: this.wantedCount,
			wantedTurn: this.wantedTurn,
			wantedTime: this.wantedTime,
			wantedReward: this.wantedReward,
			wantedName: this.wantedName,
			wantedData: this.wantedData,
			wantedEventData: this.wantedEventData,
			wantedPlace: this.wantedPlace,
			guReward: this.guReward,
			stoneStart: this.stoneStart,
			stoneTime: this.stoneTime,
			killedNpcIds: [...this._killedNpcIds],
		};
	}

	restore(data: unknown): void {
		if (data == null || typeof data !== "object") {
			return;
		}
		const record = data as GameTaskState;
		this.freeWork = record.freeWork ?? this.freeWork;
		this.killId = record.killId ?? this.killId;
		this.killName = record.killName ?? this.killName;
		this.killTime = record.killTime ?? this.killTime;
		this.killReward = record.killReward ?? this.killReward;
		this.visitId = record.visitId ?? this.visitId;
		this.visitName = record.visitName ?? this.visitName;
		this.visitTime = record.visitTime ?? this.visitTime;
		this.visitReward = record.visitReward ?? this.visitReward;
		this.findType = record.findType ?? this.findType;
		this.findId = record.findId ?? this.findId;
		this.findName = record.findName ?? this.findName;
		this.findTime = record.findTime ?? this.findTime;
		this.findReward = record.findReward ?? this.findReward;
		this.finishFlag = record.finishFlag ?? this.finishFlag;
		this.wantedCount = record.wantedCount ?? this.wantedCount;
		this.wantedTurn = record.wantedTurn ?? this.wantedTurn;
		this.wantedTime = record.wantedTime ?? this.wantedTime;
		this.wantedReward = record.wantedReward ?? this.wantedReward;
		this.wantedName = record.wantedName ?? this.wantedName;
		this.wantedData = record.wantedData ?? this.wantedData;
		this.wantedEventData = isMapEventData(record.wantedEventData)
			? record.wantedEventData
			: this.wantedEventData;
		this.wantedPlace = record.wantedPlace ?? this.wantedPlace;
		this.guReward = record.guReward ?? this.guReward;
		this.stoneStart = record.stoneStart ?? this.stoneStart;
		this.stoneTime = record.stoneTime ?? this.stoneTime;
		this._killedNpcIds.clear();
		for (const id of record.killedNpcIds ?? []) {
			this._killedNpcIds.add(id);
		}
	}

	private _calculateTaskReward(
		index: number,
		total: number,
		targetExp: number,
	): number {
		const actorExp = Math.max(0, this._actor.exp);
		let reward = (200 * (index + 1)) / total;
		reward *= 1 + this.calLog10(actorExp / 10000);
		const denominator = (actorExp + targetExp) ** 2;
		if (denominator > 0) {
			reward *= (actorExp * targetExp) / denominator;
		} else {
			reward = 0;
		}
		reward += this._randomInt(this._intelligence) + this._randomInt(this._luck);
		if (this._fastMode) {
			reward *= 100 + (this._randomInt(this._luck) * 2) / 5;
			reward /= 50;
		} else {
			reward = Math.min(reward, 200);
		}
		return Math.floor(reward);
	}

	private _taskDeadlineAndReward(type: TaskKind): readonly [number, number] {
		switch (type) {
			case 1:
				return [this.visitTime, this.visitReward];
			case 2:
				return [this.findTime, this.findReward];
			case 3:
				return [this.killTime, this.killReward];
		}
	}

	private _actorMaxKungfuLevel(): number {
		return Math.max(
			this._actor.level,
			0,
			...this._actor.kungfuList.map((entry) => entry.level),
		);
	}

	private _createBadmanEvent(placeIndex: number, gender: number): MapEventData {
		const coordinates = coordinateList(this._tasks.badArea[placeIndex]);
		const choices = coordinates.length > 0 ? coordinates : [[0, 0] as const];
		const player = currentPlayerPosition();
		let selected = choices[this._randomInt(choices.length)] ?? choices[0];
		const maxAttempts = Math.max(choices.length * 2, 1);
		for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
			if (
				this.wantedPlace !== 10 ||
				player == null ||
				selected[0] !== player.x ||
				selected[1] !== player.y
			) {
				break;
			}
			selected = choices[this._randomInt(choices.length)] ?? selected;
		}
		return makeBadmanEvent(this.wantedName, selected[0], selected[1], gender);
	}

	private _actorMinKungfuLevel(): number {
		if (this._actor.kungfuList.length === 0) {
			return this._actor.level;
		}
		return Math.min(...this._actor.kungfuList.map((entry) => entry.level));
	}

	private _randomInt(max: number): number {
		if (max <= 0) {
			return 0;
		}
		return Math.floor(clampRandom(this._rng()) * Math.floor(max));
	}

	private _itemNumber(type: 1 | 2 | 3, id: number): number {
		switch (type) {
			case 1:
				return this._party.itemNumber(id);
			case 2:
				return this._party.weaponNumber(id);
			case 3:
				return this._party.armorNumber(id);
		}
	}
}
