import { describe, expect, it } from "vitest";
import { Game_Actor } from "../../src/data/Game_Actor";
import {
	fullInternalPowerLimit,
	fullMagicPowerLimit,
	meditateInternalPowerStep,
	meditateMagicPowerStep,
	recoverHpWithInternalPower,
	setInternalPowerBoost,
	setMagicPowerBoost,
} from "../../src/systems/internal-power";
import actorsJson from "../../public/data/Actors.json";

function makeActor(): Game_Actor {
	return new Game_Actor(actorsJson[1] as NonNullable<(typeof actorsJson)[1]>);
}

function equipInternalKungfu(
	actor: Game_Actor,
	basicLevel = 40,
	specialLevel = 30,
): void {
	actor.learnKungfu(1, basicLevel);
	actor.learnKungfu(16, specialLevel);
	actor.setKungfuEquipped(16, true);
}

function equipMagicKungfu(
	actor: Game_Actor,
	basicLevel = 50,
	specialLevel = 40,
): void {
	actor.learnKungfu(8, basicLevel);
	actor.learnKungfu(52, specialLevel);
	actor.setKungfuEquipped(52, true);
}

describe("internal power resources", () => {
	it("meditates internal power above max FP and raises max FP at the Ruby threshold", () => {
		const actor = makeActor();
		equipInternalKungfu(actor);
		actor.gainMaxSp(100);

		const charging = meditateInternalPowerStep(actor);

		expect(charging.ok).toBe(true);
		expect(charging.speed).toBe(9);
		expect(charging.current).toBe(109);
		expect(charging.maximum).toBe(100);
		expect(charging.fullLimit).toBe(500);
		expect(actor.sp).toBe(109);

		actor.setSpForMeditation(200);
		const raised = meditateInternalPowerStep(actor);

		expect(raised.ok).toBe(true);
		expect(raised.gainedMaximum).toBe(true);
		expect(raised.maximum).toBe(101);
		expect(actor.maxsp).toBe(101);
		expect(actor.sp).toBe(0);
	});

	it("stops internal meditation when max FP reaches the effective level cap", () => {
		const actor = makeActor();
		equipInternalKungfu(actor, 20, 20);
		actor.gainMaxSp(300);
		actor.setSpForMeditation(600);

		const result = meditateInternalPowerStep(actor);

		expect(result.ok).toBe(false);
		expect(result.reason).toBe("level-limit");
		expect(result.fullLimit).toBe(300);
		expect(actor.maxsp).toBe(300);
		expect(actor.sp).toBe(300);
	});

	it("meditates magic power and caps the selected magic boost", () => {
		const actor = makeActor();
		equipMagicKungfu(actor);
		actor.gainMaxMp(50);
		actor.setMpForMeditation(100);

		const raised = meditateMagicPowerStep(actor);
		const boost = setMagicPowerBoost(actor, 99);

		expect(raised.ok).toBe(true);
		expect(raised.speed).toBe(10);
		expect(raised.maximum).toBe(51);
		expect(actor.maxmp).toBe(51);
		expect(actor.mp).toBe(0);
		expect(fullMagicPowerLimit(actor)).toBe(650);
		expect(boost.ok).toBe(true);
		expect(boost.value).toBe(32);
		expect(boost.maximum).toBe(32);
		expect(boost.capped).toBe(true);
	});

	it("caps internal force boost at half the effective internal kungfu level", () => {
		const actor = makeActor();
		equipInternalKungfu(actor);

		const result = setInternalPowerBoost(actor, 99);

		expect(result.ok).toBe(true);
		expect(result.value).toBe(25);
		expect(result.maximum).toBe(25);
		expect(result.capped).toBe(true);
		expect(actor.fpPlus).toBe(25);
		expect(actor.fp_plus).toBe(25);
	});

	it("recovers HP by spending FP with the Ruby Scene_FP formula", () => {
		const actor = makeActor();
		equipInternalKungfu(actor, 60, 30);
		actor.gainMaxSp(100);
		actor.hp = actor.maxhp - 50;

		const fullRecovery = recoverHpWithInternalPower(actor);

		expect(fullInternalPowerLimit(actor)).toBe(600);
		expect(fullRecovery.ok).toBe(true);
		expect(fullRecovery.fpCost).toBe(72);
		expect(fullRecovery.hpRecovered).toBe(50);
		expect(actor.hp).toBe(actor.maxhp);
		expect(actor.sp).toBe(28);

		actor.hp = actor.maxhp - 100;
		actor.sp = 20;
		const partialRecovery = recoverHpWithInternalPower(actor);

		expect(partialRecovery.ok).toBe(true);
		expect(partialRecovery.fpCost).toBe(20);
		expect(partialRecovery.hpRecovered).toBe(14);
		expect(actor.hp).toBe(actor.maxhp - 86);
		expect(actor.sp).toBe(0);
	});

	it("reports Ruby menu precondition failures without mutating resources", () => {
		const actor = makeActor();
		actor.learnKungfu(1, 80);
		actor.gainMaxSp(50);
		actor.hp = actor.maxhp - 10;

		expect(meditateInternalPowerStep(actor).reason).toBe("no-internal-kungfu");
		expect(setInternalPowerBoost(actor, 10).reason).toBe("no-internal-kungfu");
		expect(recoverHpWithInternalPower(actor).reason).toBe("no-internal-kungfu");

		equipInternalKungfu(actor);
		actor.sp = 0;
		expect(recoverHpWithInternalPower(actor).reason).toBe("fp-insufficient");

		actor.sp = 20;
		actor.hp = actor.maxhp;
		expect(recoverHpWithInternalPower(actor).reason).toBe("hp-full");
	});
});
