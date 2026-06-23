import { describe, expect, it } from "vitest";
import { Game_Actor, type EquipItem } from "../../../src/data/Game_Actor";
import actorsJson from "../../../public/data/Actors.json";

// Actors.rxdata[0] 是 RMXP 的空槽位(null)，[1] 起才是角色模板
const actorOne = actorsJson[1] as NonNullable<(typeof actorsJson)[1]>;

describe("Game_Actor", () => {
	it("loads actor 1 from real Actors.json", () => {
		const actor = new Game_Actor(actorOne);

		expect(actor.id).toBe(actorOne.id);
		expect(actor.name).toBe(actorOne.name);
		expect(actor.characterName).toBe("MainChar_Boy");
		expect(actor.classId).toBe(0);
		expect(actor.gender).toBe(0);
		expect(actor.atk).toBeGreaterThan(0);
	});

	it("tracks exp and can level up", () => {
		const actor = new Game_Actor(actorOne);

		actor.gainExp(50);
		expect(actor.exp).toBeGreaterThanOrEqual(50);

		const beforeLevel = actor.level;
		const beforeHp = actor.maxhp;
		const beforeAtk = actor.atk;

		actor.levelUp();

		expect(actor.level).toBe(beforeLevel + 1);
		expect(actor.maxhp).toBeGreaterThan(beforeHp);
		expect(actor.atk).toBeGreaterThan(beforeAtk);
	});

	it("raises atk when equipping a weapon and lowers it when unequipping", () => {
		const actor = new Game_Actor(actorOne);
		const weapon = { id: 1, atk: 17 };

		const baseAtk = actor.atk;

		actor.equip(0, weapon);
		expect(actor.atk).toBe(baseAtk + 17);

		actor.unequip(0);
		expect(actor.atk).toBe(baseAtk);
	});

	it("reports the same stats before any equipment is worn", () => {
		const actor = new Game_Actor(actorOne);

		expect(actor.maxsp).toBe(0);
		expect(actor.def).toBe(1);
		expect(actor.spi).toBe(55);
		expect(actor.agi).toBe(55);
	});

	it("tracks GMUD attributes, magic power and derived ability checks", () => {
		const actor = new Game_Actor(actorOne);
		actor.restore({
			baseStr: 30,
			baseAgi: 21,
			baseInt: 18,
			baseBon: 31,
			baseFace: 24,
			baseLuck: 19,
			age: 22,
			fp_plus: 5,
			mpPlus: 7,
			maxmp: 1000,
			mp: 800,
		});
		actor.learnKungfu(1, 10);
		actor.learnKungfu(2, 20);
		actor.learnKungfu(9, 10);
		actor.learnKungfu(11, 30);
		actor.learnKungfu(22, 20);
		actor.equip(0, {
			id: 1,
			str_plus: 3,
			agi_plus: 2,
			int_plus: 4,
			bon_plus: 2,
			fac_plus: 5,
		});

		expect(actor.baseStr).toBe(30);
		expect(actor.baseAgi).toBe(21);
		expect(actor.baseInt).toBe(18);
		expect(actor.baseBon).toBe(31);
		expect(actor.age).toBe(22);
		expect(actor.baseFace).toBe(24);
		expect(actor.strength).toBe(35);
		expect(actor.naturalAgi).toBe(24);
		expect(actor.intelligence).toBe(25);
		expect(actor.bon).toBe(34);
		expect(actor.face).toBe(31);
		expect(actor.luck).toBe(19);
		expect(actor.fpPlus).toBe(5);
		expect(actor.fp_plus).toBe(5);
		expect(actor.mpPlus).toBe(7);
		expect(actor.mp_plus).toBe(7);
		expect(actor.maxmp).toBe(1000);
		expect(actor.mp).toBe(800);

		const restored = new Game_Actor(actorOne);
		restored.restore(actor.toJSON());

		expect(restored.strength).toBe(35);
		expect(restored.naturalAgi).toBe(24);
		expect(restored.intelligence).toBe(25);
		expect(restored.bon).toBe(34);
		expect(restored.age).toBe(22);
		expect(restored.face).toBe(31);
		expect(restored.fpPlus).toBe(5);
		expect(restored.mpPlus).toBe(7);
		expect(restored.maxmp).toBe(1000);
		expect(restored.mp).toBe(800);
	});

	it("equips a weapon by type into slot 0", () => {
		const actor = new Game_Actor(actorOne);
		const weapon: EquipItem = { id: 1, name: "木剑", atk: 10, str_plus: 2 };

		actor.equipByType("weapon", weapon);

		expect(actor.equips[0]).toBe(weapon);
		expect(actor.equips[1]).toBeNull();
	});

	it("equips armor by type into slot 1", () => {
		const actor = new Game_Actor(actorOne);
		const armor: EquipItem = { id: 2, name: "布衣", def: 5, agi_plus: 1 };

		actor.equipByType("armor", armor);

		expect(actor.equips[1]).toBe(armor);
		expect(actor.equips[0]).toBeNull();
	});

	it("returns true from isEquipped when an item id is present", () => {
		const actor = new Game_Actor(actorOne);
		const item: EquipItem = { id: 7, name: "测试装备" };

		actor.equip(2, item);

		expect(actor.isEquipped(7)).toBe(true);
	});

	it("returns false from isEquipped when an item id is not present", () => {
		const actor = new Game_Actor(actorOne);

		actor.equip(0, { id: 1, name: "木剑" });
		actor.equip(1, { id: 2, name: "布衣" });

		expect(actor.isEquipped(999)).toBe(false);
	});

	it("tracks NPC kill statistics and restores them from save data", () => {
		const actor = new Game_Actor(actorOne);

		actor.recordNpcKill(12);
		actor.recordNpcKill(12);
		actor.taskKill = 2;
		actor.badmanKill = 1;
		actor.morals = 80;
		actor.tanId = 3;
		actor.swordBattle = true;
		actor.haveNewHome = true;
		actor.roomLevel = 2;
		actor.swordType = 1;
		actor.inputName = true;
		actor.swordName = "青锋";
		actor.swordTimes = 2;
		actor.sword1 = 30;
		actor.sword2 = 103;
		actor.sword3 = 205;
		actor.dance = 321;
		actor.ball = 456;
		actor.gainMaxSp(150);

		const restored = new Game_Actor(actorOne);
		restored.restore(actor.toJSON());

		expect(actor.killNum).toBe(2);
		expect(actor.killList).toEqual([12]);
		expect(restored.killNum).toBe(2);
		expect(restored.killList).toEqual([12]);
		expect(restored.taskKill).toBe(2);
		expect(restored.badmanKill).toBe(1);
		expect(restored.morals).toBe(80);
		expect(restored.tanId).toBe(3);
		expect(restored.swordBattle).toBe(true);
		expect(restored.haveNewHome).toBe(true);
		expect(restored.roomLevel).toBe(2);
		expect(restored.swordType).toBe(1);
		expect(restored.inputName).toBe(true);
		expect(restored.swordName).toBe("青锋");
		expect(restored.swordTimes).toBe(2);
		expect(restored.sword1).toBe(30);
		expect(restored.sword2).toBe(103);
		expect(restored.sword3).toBe(205);
		expect(restored.dance).toBe(321);
		expect(restored.ball).toBe(456);
		expect(restored.maxsp).toBe(actor.maxsp);
	});

	it("tracks kungfu progress and levels up at the Ruby threshold", () => {
		const actor = new Game_Actor(actorOne);

		expect(actor.kungfuListSpace()).toBe(20);
		expect(actor.checkKungfuExp(11)).toBe(true);

		const first = actor.learnKungfu(11);
		expect(first).toMatchObject({ id: 11, level: 0, points: 0 });
		expect(actor.getKungfuIndex(11)).toBe(0);
		expect(actor.getKungfuLevel(11)).toBe(0);

		const progress = actor.addKungfuProgress(11, 1);

		expect(progress?.leveledUp).toBe(true);
		expect(actor.getKungfuLevel(11)).toBe(1);
		expect(actor.kungfuList[0].points).toBe(0);
	});

	it("checks kungfu exp requirements using level cubed over ten", () => {
		const actor = new Game_Actor(actorOne);
		actor.learnKungfu(11, 10);

		expect(actor.checkKungfuExp(11)).toBe(false);

		actor.gainExp(100);

		expect(actor.checkKungfuExp(11)).toBe(true);
	});

	it("refuses new kungfu entries when the kungfu list is full", () => {
		const actor = new Game_Actor(actorOne);
		for (let id = 1; id <= 20; id += 1) {
			expect(actor.learnKungfu(id)).not.toBeNull();
		}

		expect(actor.fullKungfuList()).toBe(true);
		expect(actor.kungfuListSpace()).toBe(0);
		expect(actor.learnKungfu(21)).toBeNull();
	});

	it("serializes and restores kungfu progress and potential", () => {
		const actor = new Game_Actor(actorOne);
		actor.classId = 9;
		actor.teacherId = 39;
		actor.gender = 2;
		actor.marry = 1;
		actor.marryName = "测试对象";
		actor.marryCrc = ["测试对象", 2719688072, 9001, 634488500];
		actor.gainPot(12);
		actor.learnKungfu(11, 3, 4);
		actor.setKungfuEquipped(11, true);
		actor.setCoupleKungfuList([[12, 80], ["bad"], [43, 120]]);

		const next = new Game_Actor(actorOne);
		next.restore(actor.toJSON());

		expect(next.classId).toBe(9);
		expect(next.teacherId).toBe(39);
		expect(next.gender).toBe(2);
		expect(next.marry).toBe(1);
		expect(next.marryName).toBe("测试对象");
		expect(next.marryCrc).toEqual(["测试对象", 2719688072, 9001, 634488500]);
		expect(next.pot).toBe(12);
		expect(next.kungfuList).toEqual([
			{ id: 11, level: 3, points: 4, equipped: true },
		]);
		expect(next.coupleKungfuList).toEqual([
			[12, 80],
			[43, 120],
		]);
	});

	it("stores parry kungfu separately and clears it when the source kungfu is unequipped", () => {
		const actor = new Game_Actor(actorOne);
		actor.learnKungfu(10, 20);
		actor.learnKungfu(12, 5);
		actor.setKungfuEquipped(12, true);
		actor.setParryKungfu(12);

		const restored = new Game_Actor(actorOne);
		restored.restore(actor.toJSON());

		expect(restored.parryKungfuId).toBe(12);

		restored.setKungfuEquipped(12, false);
		expect(restored.parryKungfuId).toBe(0);

		restored.setParryKungfu(999);
		expect(restored.parryKungfuId).toBe(0);
	});
});
