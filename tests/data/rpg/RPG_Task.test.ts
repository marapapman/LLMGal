import { describe, expect, it } from "vitest";
import { RPG_Task, type RPG_TaskData } from "../../../src/data/rpg/RPG_Task";
import taskJson from "../../../public/data/GmudTask.json";

describe("RPG_Task", () => {
	it("loads task tables from exported GmudTask data", () => {
		const task = new RPG_Task(taskJson as RPG_TaskData);

		expect(task.npcList.length).toBeGreaterThan(100);
		expect(task.findList.length).toBeGreaterThan(50);
		expect(task.badMap.length).toBeGreaterThan(0);
		expect(task.swordWeapon).toEqual([8, 15, 25, 21]);
		expect(task.tanFinish).toBe("你已经功德圆满！");
	});

	it("normalizes hidden quest ids to numeric lookup keys", () => {
		const task = new RPG_Task(taskJson as RPG_TaskData);

		expect(task.questForNpc(2)).toEqual([
			[1, 1, 6, 2],
			[3, 2, 1],
		]);
		expect(task.questForNpc(9999)).toBeNull();
	});
});
