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

type TaskKind = 1 | 2 | 3;
type Rng = () => number;
type Clock = () => number;

interface NamedData {
	name?: string;
	can_add?: boolean;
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
	wantedPlace?: number;
	guReward?: number;
	stoneStart?: boolean;
	stoneTime?: number;
	killedNpcIds?: number[];
}

const DEFAULT_WANTED_COOLDOWN = 300;
const DEFAULT_STONE_COOLDOWN = 180;
const TASK_REWARD_GRACE_SECONDS = 1200;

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
		this._now = options.now ?? (() => 0);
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
