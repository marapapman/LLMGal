import type { Game_Actor, KungfuProgress } from "../data/Game_Actor";
import {
	equippedInternalKungfuLevel,
	equippedMagicKungfuLevel,
} from "./battle/actions";
import gmudKungfuJson from "../../public/data/GmudKungfu.json";

export type PowerResource = "fp" | "mp";

export type PowerFailureReason =
	| "no-internal-kungfu"
	| "no-magic-kungfu"
	| "level-limit"
	| "fp-insufficient"
	| "hp-full";

export interface MeditationResult {
	ok: boolean;
	resource: PowerResource;
	reason?: PowerFailureReason;
	speed: number;
	current: number;
	maximum: number;
	fullLimit: number;
	progress: number;
	gainedMaximum: boolean;
}

export interface BoostResult {
	ok: boolean;
	resource: PowerResource;
	reason?: PowerFailureReason;
	value: number;
	maximum: number;
	capped: boolean;
}

export interface RecoverHpResult {
	ok: boolean;
	reason?: PowerFailureReason;
	hpRecovered: number;
	fpCost: number;
	hp: number;
	fp: number;
}

const BASIC_INTERNAL_KUNGFU_ID = 1;
const BASIC_MAGIC_KUNGFU_ID = 8;
const SPECIAL_KUNGFU_ID_MIN = 12;
const RESOURCE_LIMIT = 65535;

interface KungfuData {
	type?: unknown;
}

const GMUD_KUNGFU = gmudKungfuJson as readonly (KungfuData | null)[];

export function meditateInternalPowerStep(actor: Game_Actor): MeditationResult {
	if (!hasEquippedSpecialKungfuOfType(actor, BASIC_INTERNAL_KUNGFU_ID)) {
		return meditationFailure("fp", "no-internal-kungfu", actor, 0);
	}
	const level = equippedInternalKungfuLevel(actor);
	return meditateResourceStep(actor, "fp", level, fullInternalPowerLimit(actor));
}

export function meditateMagicPowerStep(actor: Game_Actor): MeditationResult {
	if (!hasEquippedSpecialKungfuOfType(actor, BASIC_MAGIC_KUNGFU_ID)) {
		return meditationFailure("mp", "no-magic-kungfu", actor, 0);
	}
	const level = equippedMagicKungfuLevel(actor);
	return meditateResourceStep(actor, "mp", level, fullMagicPowerLimit(actor));
}

export function setInternalPowerBoost(
	actor: Game_Actor,
	value: number,
): BoostResult {
	if (!hasEquippedSpecialKungfuOfType(actor, BASIC_INTERNAL_KUNGFU_ID)) {
		return boostFailure("fp", "no-internal-kungfu", actor.fpPlus, 0);
	}
	const maximum = Math.floor(equippedInternalKungfuLevel(actor) / 2);
	const boost = clampPowerBoost(value, maximum);
	actor.fpPlus = boost;
	return {
		ok: true,
		resource: "fp",
		value: actor.fpPlus,
		maximum,
		capped: boost < normalizeNonNegative(value),
	};
}

export function setMagicPowerBoost(
	actor: Game_Actor,
	value: number,
): BoostResult {
	if (!hasEquippedSpecialKungfuOfType(actor, BASIC_MAGIC_KUNGFU_ID)) {
		return boostFailure("mp", "no-magic-kungfu", actor.mpPlus, 0);
	}
	const maximum = Math.floor(equippedMagicKungfuLevel(actor) / 2);
	const boost = clampPowerBoost(value, maximum);
	actor.mpPlus = boost;
	return {
		ok: true,
		resource: "mp",
		value: actor.mpPlus,
		maximum,
		capped: boost < normalizeNonNegative(value),
	};
}

export function recoverHpWithInternalPower(actor: Game_Actor): RecoverHpResult {
	if (!hasEquippedSpecialKungfuOfType(actor, BASIC_INTERNAL_KUNGFU_ID)) {
		return recoverFailure("no-internal-kungfu", actor);
	}
	if (actor.sp < 20) {
		return recoverFailure("fp-insufficient", actor);
	}
	if (actor.hp >= actor.maxhp) {
		return recoverFailure("hp-full", actor);
	}

	const level = equippedInternalKungfuLevel(actor);
	const hpMissing = actor.maxhp - actor.hp;
	const recoverFactor = 10 + Math.floor(level / 15);
	let fpCost = Math.floor((hpMissing * 20) / recoverFactor) + 1;
	let hpRecovered = hpMissing;
	if (fpCost > actor.sp) {
		fpCost = actor.sp;
		hpRecovered = Math.floor((fpCost * recoverFactor) / 20);
		actor.hp += hpRecovered;
	} else {
		actor.hp = actor.maxhp;
	}
	actor.sp -= fpCost;

	return {
		ok: true,
		hpRecovered,
		fpCost,
		hp: actor.hp,
		fp: actor.sp,
	};
}

export function fullInternalPowerLimit(actor: Game_Actor): number {
	return fullPowerLimit(actor, equippedInternalKungfuLevel(actor));
}

export function fullMagicPowerLimit(actor: Game_Actor): number {
	return fullPowerLimit(actor, equippedMagicKungfuLevel(actor));
}

function meditateResourceStep(
	actor: Game_Actor,
	resource: PowerResource,
	level: number,
	fullLimit: number,
): MeditationResult {
	const speed = meditationSpeed(actor, level);
	const current = resource === "fp" ? actor.sp : actor.mp;
	const maximum = resource === "fp" ? actor.maxsp : actor.maxmp;
	const meditationMaximum = meditationCurrentLimit(maximum);
	const next = current + speed;
	if (next > meditationMaximum) {
		const nextMaximum = maximum + 1;
		if (nextMaximum > fullLimit) {
			setMeditationCurrent(actor, resource, maximum);
			return {
				ok: false,
				resource,
				reason: "level-limit",
				speed,
				current: maximum,
				maximum,
				fullLimit,
				progress: 200,
				gainedMaximum: false,
			};
		}
		increaseMaximum(actor, resource);
		setMeditationCurrent(actor, resource, 0);
		return {
			ok: true,
			resource,
			speed,
			current: 0,
			maximum: nextMaximum,
			fullLimit,
			progress: 0,
			gainedMaximum: true,
		};
	}

	setMeditationCurrent(actor, resource, next);
	return {
		ok: true,
		resource,
		speed,
		current: resource === "fp" ? actor.sp : actor.mp,
		maximum,
		fullLimit,
		progress: meditationProgress(next, meditationMaximum),
		gainedMaximum: false,
	};
}

function meditationFailure(
	resource: PowerResource,
	reason: PowerFailureReason,
	actor: Game_Actor,
	speed: number,
): MeditationResult {
	const current = resource === "fp" ? actor.sp : actor.mp;
	const maximum = resource === "fp" ? actor.maxsp : actor.maxmp;
	return {
		ok: false,
		resource,
		reason,
		speed,
		current,
		maximum,
		fullLimit: resource === "fp"
			? fullInternalPowerLimit(actor)
			: fullMagicPowerLimit(actor),
		progress: meditationProgress(current, meditationCurrentLimit(maximum)),
		gainedMaximum: false,
	};
}

function boostFailure(
	resource: PowerResource,
	reason: PowerFailureReason,
	value: number,
	maximum: number,
): BoostResult {
	return {
		ok: false,
		resource,
		reason,
		value,
		maximum,
		capped: false,
	};
}

function recoverFailure(
	reason: PowerFailureReason,
	actor: Game_Actor,
): RecoverHpResult {
	return {
		ok: false,
		reason,
		hpRecovered: 0,
		fpCost: 0,
		hp: actor.hp,
		fp: actor.sp,
	};
}

function fullPowerLimit(actor: Game_Actor, effectiveLevel: number): number {
	const ageFactor = Math.min(actor.age, 60) - 14;
	const limit = effectiveLevel * 10 +
		Math.floor(actor.exp / 1000) +
		ageFactor * actor.baseBon;
	return Math.max(0, Math.min(limit, RESOURCE_LIMIT));
}

function meditationSpeed(actor: Game_Actor, effectiveLevel: number): number {
	return Math.floor(effectiveLevel / 10) + Math.floor(actor.bon / 5);
}

function meditationCurrentLimit(maximum: number): number {
	return Math.max(1, Math.min(maximum * 2, RESOURCE_LIMIT));
}

function meditationProgress(current: number, maximum: number): number {
	return Math.max(0, Math.min(Math.floor((200 * current) / maximum), 200));
}

function increaseMaximum(actor: Game_Actor, resource: PowerResource): void {
	if (resource === "fp") {
		actor.gainMaxSp(1);
	} else {
		actor.gainMaxMp(1);
	}
}

function setMeditationCurrent(
	actor: Game_Actor,
	resource: PowerResource,
	value: number,
): void {
	if (resource === "fp") {
		actor.setSpForMeditation(value);
	} else {
		actor.setMpForMeditation(value);
	}
}

function clampPowerBoost(value: number, maximum: number): number {
	return Math.min(normalizeNonNegative(value), Math.max(0, maximum));
}

function normalizeNonNegative(value: number): number {
	if (!Number.isFinite(value)) {
		return 0;
	}
	return Math.max(0, Math.floor(value));
}

function hasEquippedSpecialKungfuOfType(
	actor: Game_Actor,
	kungfuType: number,
): boolean {
	return actor.kungfuList.some(
		(entry) =>
			entry.equipped &&
			entry.id >= SPECIAL_KUNGFU_ID_MIN &&
			kungfuTypeForEntry(entry) === kungfuType,
	);
}

function kungfuTypeForEntry(entry: KungfuProgress): number {
	const type = Number(GMUD_KUNGFU[entry.id]?.type);
	return Number.isFinite(type) ? Math.floor(type) : 0;
}
