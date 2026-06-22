import { describe, expect, it } from "vitest";
import { RPG_Kungfu, type RPG_KungfuData } from "../../../src/data/rpg/RPG_Kungfu";
import kungfuJson from "../../../public/data/GmudKungfu.json";

describe("RPG_Kungfu", () => {
	it("loads kungfu metadata from exported GmudKungfu data", () => {
		const kungfu = new RPG_Kungfu(kungfuJson[12] as RPG_KungfuData);

		expect(kungfu.id).toBe(12);
		expect(kungfu.name).toBe("八卦游身掌");
		expect(kungfu.type).toBe(2);
		expect(kungfu.skill).toEqual([1, 0, 0, 0]);
		expect(kungfu.specialSkillIds).toEqual([1]);
	});

	it("normalizes attack and defense text lists safely", () => {
		const basic = new RPG_Kungfu(kungfuJson[2] as RPG_KungfuData);
		const empty = new RPG_Kungfu({});

		expect(basic.attackWords[0][1]).toContain("user");
		expect(empty.id).toBe(0);
		expect(empty.attackWords).toEqual([]);
		expect(empty.defenseWords).toEqual([]);
	});
});
