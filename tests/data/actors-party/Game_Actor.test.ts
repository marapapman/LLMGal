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
});
