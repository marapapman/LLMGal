export type TaskTargetType = 0 | 1 | 2 | 3;
export type TaskTargetTuple = readonly [TaskTargetType, number, number];
export type QuestNeedTuple = readonly [number, 1 | 2 | 3, number, number];
export type QuestRewardTuple = readonly [1 | 2 | 3, number, number];
export type QuestTuple = readonly [QuestNeedTuple, QuestRewardTuple];

export interface RPG_TaskData {
	__class?: string;
	npc_list?: unknown[];
	find_list?: unknown[];
	bad_map?: unknown[];
	bad_area?: unknown[];
	bad_data?: unknown[];
	quest_list?: Record<string, unknown>;
	teacher_need?: Record<string, unknown>;
	tan_reward?: unknown[];
	tan_finish?: string;
	tan_map_xy?: Record<string, unknown>;
	sword_weapon?: unknown[];
}

function asFiniteNumber(value: unknown, fallback = 0): number {
	const number = Number(value);
	return Number.isFinite(number) ? number : fallback;
}

function asTargetType(value: unknown): TaskTargetType | null {
	const number = asFiniteNumber(value, -1);
	return number === 0 || number === 1 || number === 2 || number === 3
		? number
		: null;
}

function parseTaskTarget(value: unknown): TaskTargetTuple | null {
	if (!Array.isArray(value) || value.length < 3) {
		return null;
	}
	const type = asTargetType(value[0]);
	if (type == null) {
		return null;
	}
	return [type, asFiniteNumber(value[1]), asFiniteNumber(value[2])];
}

function parseQuest(value: unknown): QuestTuple | null {
	if (!Array.isArray(value) || value.length < 2) {
		return null;
	}
	const need = value[0];
	const reward = value[1];
	if (!Array.isArray(need) || !Array.isArray(reward)) {
		return null;
	}
	const questType = asFiniteNumber(need[0]);
	const needType = asFiniteNumber(need[1]);
	const rewardType = asFiniteNumber(reward[0]);
	if (
		(questType !== 1 && questType !== 2) ||
		(needType !== 1 && needType !== 2 && needType !== 3) ||
		(rewardType !== 1 && rewardType !== 2 && rewardType !== 3)
	) {
		return null;
	}
	return [
		[questType, needType, asFiniteNumber(need[2]), asFiniteNumber(need[3])],
		[rewardType, asFiniteNumber(reward[1]), asFiniteNumber(reward[2])],
	];
}

function parseNumberArray(value: unknown): number[] {
	return Array.isArray(value) ? value.map((entry) => asFiniteNumber(entry)) : [];
}

function parseUnknownArray(value: unknown): unknown[] {
	return Array.isArray(value) ? [...value] : [];
}

export class RPG_Task {
	readonly npcList: TaskTargetTuple[];
	readonly findList: TaskTargetTuple[];
	readonly badMap: number[];
	readonly badArea: unknown[];
	readonly badData: unknown[];
	readonly questList: ReadonlyMap<number, QuestTuple>;
	readonly teacherNeed: ReadonlyMap<number, unknown>;
	readonly tanReward: string[];
	readonly tanFinish: string;
	readonly tanMapXy: ReadonlyMap<number, unknown>;
	readonly swordWeapon: number[];

	constructor(data: RPG_TaskData = {}) {
		this.npcList = parseUnknownArray(data.npc_list)
			.map((entry) => parseTaskTarget(entry))
			.filter((entry): entry is TaskTargetTuple => entry != null);
		this.findList = parseUnknownArray(data.find_list)
			.map((entry) => parseTaskTarget(entry))
			.filter((entry): entry is TaskTargetTuple => entry != null);
		this.badMap = parseNumberArray(data.bad_map);
		this.badArea = parseUnknownArray(data.bad_area);
		this.badData = parseUnknownArray(data.bad_data);
		this.questList = new Map(
			Object.entries(data.quest_list ?? {})
				.map(([key, value]) => [Number(key), parseQuest(value)] as const)
				.filter((entry): entry is readonly [number, QuestTuple] =>
					Number.isFinite(entry[0]) && entry[1] != null,
				),
		);
		this.teacherNeed = new Map(
			Object.entries(data.teacher_need ?? {}).map(([key, value]) => [
				Number(key),
				value,
			]),
		);
		this.tanReward = parseUnknownArray(data.tan_reward).map((entry) =>
			String(entry),
		);
		this.tanFinish = data.tan_finish ?? "";
		this.tanMapXy = new Map(
			Object.entries(data.tan_map_xy ?? {}).map(([key, value]) => [
				Number(key),
				value,
			]),
		);
		this.swordWeapon = parseNumberArray(data.sword_weapon);
	}

	questForNpc(npcId: number): QuestTuple | null {
		return this.questList.get(npcId) ?? null;
	}
}
