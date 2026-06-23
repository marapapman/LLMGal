import { describe, expect, it } from "vitest";
import { Game_Actor } from "../../src/data/Game_Actor";
import {
	basicKungfuIdFor,
	effectiveKungfuLevel,
	practiceKungfuStep,
	practiceList,
} from "../../src/systems/practice";
import actorsJson from "../../public/data/Actors.json";

function makeActor(): Game_Actor {
	return new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
}

function makePracticeReadyActor(): Game_Actor {
	const actor = makeActor();
	actor.gainExp(100_000);
	actor.gainMaxSp(2_000);
	actor.hp = actor.maxhp;
	return actor;
}

describe("practice", () => {
	it("lists equipped hand, weapon and dodge special kungfu in Ruby practice order", () => {
		const actor = makeActor();
		actor.learnKungfu(2, 20);
		actor.learnKungfu(12, 10);
		actor.setKungfuEquipped(12, true);
		actor.learnKungfu(4, 20);
		actor.learnKungfu(18, 10);
		actor.setKungfuEquipped(18, true);
		actor.learnKungfu(9, 20);
		actor.learnKungfu(15, 10);
		actor.setKungfuEquipped(15, true);
		actor.learnKungfu(52, 10);
		actor.setKungfuEquipped(52, true);

		expect(practiceList(actor)).toEqual([12, 18, 15]);
	});

	it("practices equipped unarmed kungfu using the basic kungfu speed", () => {
		const actor = makePracticeReadyActor();
		actor.learnKungfu(2, 20);
		actor.learnKungfu(12, 3, 15);
		actor.setKungfuEquipped(12, true);

		const result = practiceKungfuStep(actor, 12);

		expect(result.ok).toBe(true);
		expect(result.basicKungfuId).toBe(2);
		expect(result.speed).toBe(5);
		expect(result.leveledUp).toBe(true);
		expect(actor.getKungfuLevel(12)).toBe(4);
		expect(actor.kungfuList.find((entry) => entry.id === 12)?.points).toBe(0);
	});

	it("rejects practice when the actor is hurt", () => {
		const actor = makePracticeReadyActor();
		actor.learnKungfu(2, 20);
		actor.learnKungfu(12, 3);
		actor.setKungfuEquipped(12, true);
		actor.hp = actor.maxhp - 1;

		const result = practiceKungfuStep(actor, 12);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("injured");
	});

	it("requires a matching weapon for weapon kungfu practice", () => {
		const actor = makePracticeReadyActor();
		actor.learnKungfu(4, 20);
		actor.learnKungfu(18, 3);
		actor.setKungfuEquipped(18, true);

		expect(practiceKungfuStep(actor, 18).reason).toBe("weapon-mismatch");

		actor.equipByType("weapon", { id: 1, name: "菜刀", atk: 17, type: 1 });
		const result = practiceKungfuStep(actor, 18);

		expect(result.ok).toBe(true);
		expect(result.basicKungfuId).toBe(4);
	});

	it("rejects practice without the matching basic kungfu", () => {
		const actor = makePracticeReadyActor();
		actor.learnKungfu(12, 3);
		actor.setKungfuEquipped(12, true);

		const result = practiceKungfuStep(actor, 12);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("no-basic");
	});

	it("rejects practice above the basic kungfu level", () => {
		const actor = makePracticeReadyActor();
		actor.learnKungfu(2, 2);
		actor.learnKungfu(12, 3);
		actor.setKungfuEquipped(12, true);

		const result = practiceKungfuStep(actor, 12);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("level-limit");
	});

	it("rejects practice without enough experience or internal power cap", () => {
		const actor = makeActor();
		actor.learnKungfu(2, 100);
		actor.learnKungfu(12, 80);
		actor.setKungfuEquipped(12, true);

		expect(practiceKungfuStep(actor, 12).reason).toBe("exp-insufficient");

		actor.gainExp(100_000);
		actor.hp = actor.maxhp;
		expect(practiceKungfuStep(actor, 12).reason).toBe("fp-insufficient");
	});

	it("exposes basic and effective level helpers", () => {
		const actor = makeActor();
		actor.learnKungfu(2, 20);
		actor.learnKungfu(12, 30);

		expect(basicKungfuIdFor(12)).toBe(2);
		expect(effectiveKungfuLevel(actor, 12)).toBe(40);
	});
});
