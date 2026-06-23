import type { Game_Actor, EquipItem } from "../data/Game_Actor";
import gmudKungfuJson from "../../public/data/GmudKungfu.json";

export type PracticeFailureReason =
	| "no-entry"
	| "injured"
	| "weapon-mismatch"
	| "no-basic"
	| "level-limit"
	| "exp-insufficient"
	| "fp-insufficient";

export interface PracticeResult {
	ok: boolean;
	reason?: PracticeFailureReason;
	speed: number;
	level: number;
	points: number;
	required: number;
	leveledUp: boolean;
	kungfuId: number;
	basicKungfuId: number;
}

interface KungfuData {
	type?: unknown;
}

const GMUD_KUNGFU = gmudKungfuJson as readonly (KungfuData | null)[];
const SPECIAL_KUNGFU_ID_MIN = 12;
const HAND_KUNGFU_TYPE = 2;
const DODGE_KUNGFU_TYPE = 9;
const WEAPON_KUNGFU_TYPE_MIN = 3;
const WEAPON_KUNGFU_TYPE_MAX = 7;
const MAX_KUNGFU_LEVEL = 255;

export function practiceList(actor: Game_Actor): number[] {
	const equipped = actor.kungfuList.filter(
		(entry) => entry.equipped && entry.id >= SPECIAL_KUNGFU_ID_MIN,
	);
	const hand = equipped.find((entry) => kungfuType(entry.id) === HAND_KUNGFU_TYPE);
	const weapon = equipped.find((entry) => isWeaponKungfuType(kungfuType(entry.id)));
	const dodge = equipped.find((entry) => kungfuType(entry.id) === DODGE_KUNGFU_TYPE);
	return [hand?.id, weapon?.id, dodge?.id].filter(
		(id): id is number => id != null && id > 0,
	);
}

export function practiceKungfuStep(
	actor: Game_Actor,
	kungfuId: number,
): PracticeResult {
	const id = normalizeId(kungfuId);
	const entry = actor.kungfuList.find((item) => item.id === id);
	const level = entry?.level ?? 0;
	const points = entry?.points ?? 0;
	const required = (level + 1) ** 2;
	const basicKungfuId = basicKungfuIdFor(id);

	if (!entry || !practiceList(actor).includes(id)) {
		return failure("no-entry", id, basicKungfuId, level, points, required);
	}
	if (actor.hp < actor.maxhp) {
		return failure("injured", id, basicKungfuId, level, points, required);
	}
	if (!practiceWeaponMatches(actor, id)) {
		return failure("weapon-mismatch", id, basicKungfuId, level, points, required);
	}
	if (actor.getKungfuLevel(basicKungfuId) === 0) {
		return failure("no-basic", id, basicKungfuId, level, points, required);
	}
	if (actor.getKungfuLevel(basicKungfuId) < level || level >= MAX_KUNGFU_LEVEL) {
		return failure("level-limit", id, basicKungfuId, level, points, required);
	}
	if (!actor.checkKungfuExp(id)) {
		return failure("exp-insufficient", id, basicKungfuId, level, points, required);
	}
	if (actor.maxsp < effectiveKungfuLevel(actor, id) * 10) {
		return failure("fp-insufficient", id, basicKungfuId, level, points, required);
	}

	const speed = Math.floor(actor.getKungfuLevel(basicKungfuId) / 5) + 1;
	const progress = actor.addKungfuProgress(id, speed);
	if (!progress) {
		return failure("no-entry", id, basicKungfuId, level, points, required);
	}
	return {
		ok: true,
		speed,
		level: progress.entry.level,
		points: progress.entry.points,
		required: progress.required,
		leveledUp: progress.leveledUp,
		kungfuId: id,
		basicKungfuId,
	};
}

export function basicKungfuIdFor(kungfuId: number): number {
	if (kungfuId <= 0) {
		return 0;
	}
	return kungfuType(kungfuId) ?? 0;
}

export function effectiveKungfuLevel(actor: Game_Actor, kungfuId: number): number {
	const basicId = basicKungfuIdFor(kungfuId);
	return Math.floor(actor.getKungfuLevel(basicId) / 2) +
		(kungfuId >= SPECIAL_KUNGFU_ID_MIN ? actor.getKungfuLevel(kungfuId) : 0);
}

function practiceWeaponMatches(actor: Game_Actor, kungfuId: number): boolean {
	const type = kungfuType(kungfuId);
	if (type == null || type === DODGE_KUNGFU_TYPE) {
		return true;
	}
	const weapon = actor.equips[0];
	if (weapon != null) {
		return type === weaponBasicKungfuId(weapon);
	}
	return type === HAND_KUNGFU_TYPE;
}

function weaponBasicKungfuId(weapon: EquipItem): number {
	const type = Number(weapon.type);
	return Number.isFinite(type) ? Math.floor(type) + WEAPON_KUNGFU_TYPE_MIN : 0;
}

function isWeaponKungfuType(type: number | null): boolean {
	return type != null &&
		type >= WEAPON_KUNGFU_TYPE_MIN &&
		type <= WEAPON_KUNGFU_TYPE_MAX;
}

function kungfuType(kungfuId: number): number | null {
	const type = Number(GMUD_KUNGFU[kungfuId]?.type);
	if (!Number.isFinite(type) || type <= 0) {
		return null;
	}
	return Math.floor(type);
}

function normalizeId(value: number): number {
	if (!Number.isFinite(value) || value <= 0) {
		return 0;
	}
	return Math.floor(value);
}

function failure(
	reason: PracticeFailureReason,
	kungfuId: number,
	basicKungfuId: number,
	level: number,
	points: number,
	required: number,
): PracticeResult {
	return {
		ok: false,
		reason,
		speed: 0,
		level,
		points,
		required,
		leveledUp: false,
		kungfuId,
		basicKungfuId,
	};
}
