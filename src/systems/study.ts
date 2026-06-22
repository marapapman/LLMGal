import type { Game_Actor } from "../data/Game_Actor";
import type { Game_Party } from "../data/Game_Party";

export type StudyFailureReason =
	| "level-limit"
	| "exp-insufficient"
	| "kungfu-list-full"
	| "no-pot"
	| "no-gold";

export interface StudyOptions {
	rng?: () => number;
	intelligence?: number;
	luck?: number;
}

export interface StudyResult {
	ok: boolean;
	reason?: StudyFailureReason;
	speed: number;
	level: number;
	points: number;
	required: number;
	leveledUp: boolean;
	goldCost: number;
}

function randomInt(max: number, rng: () => number): number {
	if (max <= 0) {
		return 0;
	}
	const value = Math.max(0, Math.min(rng(), 0.999999999));
	return Math.floor(value * Math.floor(max));
}

export function studyGold(level: number): number {
	if (level <= 20) return 5;
	if (level <= 30) return 10;
	if (level <= 60) return 50;
	if (level <= 80) return 150;
	if (level <= 100) return 300;
	if (level <= 120) return 500;
	return 1000;
}

export function studyKungfuStep(
	actor: Game_Actor,
	party: Game_Party,
	kungfuId: number,
	maxLevel: number,
	options: StudyOptions = {},
): StudyResult {
	const existingLevel = actor.getKungfuLevel(kungfuId);
	const existingEntry = actor.kungfuList.find((entry) => entry.id === kungfuId);
	const required = (existingLevel + 1) ** 2;
	if (existingLevel > maxLevel || existingLevel >= 255) {
		return failure("level-limit", existingLevel, existingEntry?.points ?? 0, required);
	}
	if (!actor.checkKungfuExp(kungfuId)) {
		return failure("exp-insufficient", existingLevel, existingEntry?.points ?? 0, required);
	}
	if (!existingEntry && actor.fullKungfuList()) {
		return failure("kungfu-list-full", existingLevel, 0, required);
	}
	if (actor.pot <= 0) {
		return failure("no-pot", existingLevel, existingEntry?.points ?? 0, required);
	}

	const goldCost = kungfuId === 11 ? studyGold(existingLevel) : 0;
	if (goldCost > 0 && party.gold < goldCost) {
		return failure("no-gold", existingLevel, existingEntry?.points ?? 0, required, goldCost);
	}

	const rng = options.rng ?? Math.random;
	const intelligence = Math.max(0, Math.floor(options.intelligence ?? actor.intelligence));
	const luck = Math.max(0, Math.floor(options.luck ?? actor.luck));
	const speed = Math.floor(
		(Math.floor(intelligence / 2) + randomInt(intelligence, rng)) / 2,
	) + randomInt(Math.floor(luck / 5), rng);

	actor.gainPot(-1);
	if (goldCost > 0) {
		party.loseGold(goldCost);
	}
	const progress = actor.addKungfuProgress(kungfuId, speed);
	if (!progress) {
		return failure("kungfu-list-full", existingLevel, existingEntry?.points ?? 0, required);
	}
	return {
		ok: true,
		speed,
		level: progress.entry.level,
		points: progress.entry.points,
		required: progress.required,
		leveledUp: progress.leveledUp,
		goldCost,
	};
}

function failure(
	reason: StudyFailureReason,
	level: number,
	points: number,
	required: number,
	goldCost = 0,
): StudyResult {
	return {
		ok: false,
		reason,
		speed: 0,
		level,
		points,
		required,
		leveledUp: false,
		goldCost,
	};
}
