import { describe, expect, it } from "vitest";
import { Game_Actor } from "../../src/data/Game_Actor";
import { Game_Party } from "../../src/data/Game_Party";
import { studyGold, studyKungfuStep } from "../../src/systems/study";
import actorsJson from "../../public/data/Actors.json";

const actorOne = actorsJson[1] as NonNullable<(typeof actorsJson)[1]>;

function makeActor(): Game_Actor {
	return new Game_Actor(actorOne);
}

describe("study system", () => {
	it("uses the original Scene_Study gold table for reading literacy", () => {
		expect(studyGold(0)).toBe(5);
		expect(studyGold(21)).toBe(10);
		expect(studyGold(31)).toBe(50);
		expect(studyGold(61)).toBe(150);
		expect(studyGold(81)).toBe(300);
		expect(studyGold(101)).toBe(500);
		expect(studyGold(121)).toBe(1000);
	});

	it("consumes potential, charges reading tuition, and levels up kungfu", () => {
		const actor = makeActor();
		const party = new Game_Party();
		actor.gainPot(3);
		party.gainGold(100);

		const result = studyKungfuStep(actor, party, 11, 10, {
			rng: () => 0,
			intelligence: 20,
			luck: 20,
		});

		expect(result).toMatchObject({
			ok: true,
			speed: 5,
			level: 1,
			points: 0,
			required: 1,
			leveledUp: true,
			goldCost: 5,
		});
		expect(actor.pot).toBe(2);
		expect(party.gold).toBe(95);
	});

	it("adds progress without tuition for non-literacy kungfu", () => {
		const actor = makeActor();
		const party = new Game_Party();
		actor.gainPot(1);
		actor.learnKungfu(12, 2, 0);

		const result = studyKungfuStep(actor, party, 12, 10, {
			rng: () => 0,
			intelligence: 20,
			luck: 20,
		});

		expect(result.ok).toBe(true);
		expect(result.level).toBe(2);
		expect(result.points).toBe(5);
		expect(result.required).toBe(9);
		expect(actor.pot).toBe(0);
		expect(party.gold).toBe(0);
	});

	it("rejects study when potential is empty", () => {
		const actor = makeActor();
		const party = new Game_Party();

		const result = studyKungfuStep(actor, party, 11, 10);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("no-pot");
	});

	it("rejects reading study when tuition is insufficient without mutating progress", () => {
		const actor = makeActor();
		const party = new Game_Party();
		actor.gainPot(1);

		const result = studyKungfuStep(actor, party, 11, 10);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("no-gold");
		expect(actor.pot).toBe(1);
		expect(actor.kungfuList).toEqual([]);
	});

	it("rejects study when exp is below the kungfu level requirement", () => {
		const actor = makeActor();
		const party = new Game_Party();
		actor.gainPot(1);
		actor.learnKungfu(11, 10);

		const result = studyKungfuStep(actor, party, 11, 10);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("exp-insufficient");
	});

	it("rejects new kungfu when the actor has no kungfu list space", () => {
		const actor = makeActor();
		const party = new Game_Party();
		actor.gainPot(1);
		for (let id = 1; id <= 20; id += 1) {
			actor.learnKungfu(id);
		}

		const result = studyKungfuStep(actor, party, 21, 10);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("kungfu-list-full");
	});
});
