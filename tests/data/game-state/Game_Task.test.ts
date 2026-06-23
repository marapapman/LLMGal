import { beforeEach, describe, expect, it } from "vitest";
import { Game_Actors } from "../../../src/data/Game_Actors";
import { Game_Party } from "../../../src/data/Game_Party";
import { Game_Task } from "../../../src/data/Game_Task";
import { Game_Temp } from "../../../src/data/Game_Temp";
import { RPG_Task, type RPG_TaskData } from "../../../src/data/rpg/RPG_Task";
import actorsJson from "../../../public/data/Actors.json";
import taskJson from "../../../public/data/GmudTask.json";

function makeFixture(rng = () => 0): {
	actor: NonNullable<ReturnType<Game_Actors["get"]>>;
	party: Game_Party;
	task: Game_Task;
	taskData: RPG_Task;
} {
	const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
	const actor = actors.get(1);
	if (!actor) {
		throw new Error("actor 1 not found");
	}
	const party = new Game_Party(actors);
	const taskData = new RPG_Task(taskJson as RPG_TaskData);
	const task = new Game_Task(actor, party, taskData, {
		rng,
		now: () => 1000,
	});
	return { actor, party, task, taskData };
}

describe("Game_Task", () => {
	let fixture: ReturnType<typeof makeFixture>;

	beforeEach(() => {
		fixture = makeFixture();
	});

	it("initializes Ruby-compatible task defaults with cooldown offsets", () => {
		expect(fixture.task.freeWork).toBe(0);
		expect(fixture.task.wantedTurn).toBe(1);
		expect(fixture.task.wantedTime).toBe(700);
		expect(fixture.task.stoneStart).toBe(false);
		expect(fixture.task.stoneTime).toBe(820);
	});

	it("generates volunteer work and consumes hp when enough stamina exists", () => {
		const { actor, task } = makeFixture(() => 0.9);
		actor.hp = 100;

		expect(task.giveWork()).toBe(3);
		expect(task.checkWorkHp()).toBe(true);
		expect(actor.hp).toBe(50);
	});

	it("clears volunteer work when hp is not above the required cost", () => {
		const { actor, task } = makeFixture();
		task.freeWork = 1;
		actor.hp = 30;

		expect(task.checkWorkHp()).toBe(false);
		expect(task.freeWork).toBe(0);
		expect(actor.hp).toBe(30);
	});

	it("starts and finishes the stone task with item and reward updates", () => {
		const { actor, party, task } = fixture;
		actor.gainExp(1500);

		task.setStone();
		expect(task.stoneStart).toBe(true);
		expect(party.itemNumber(29)).toBe(1);

		const reward = task.finishStone();

		expect(task.stoneStart).toBe(false);
		expect(party.itemNumber(29)).toBe(0);
		expect(reward).toMatchObject({ exp: 41, pot: 20, money: 0 });
		expect(reward.showExp).toBe(true);
		expect(reward.showPot).toBe(true);
		expect(reward.showMoney).toBe(false);
		expect(actor.exp).toBe(1541);
		expect(actor.pot).toBe(20);
	});

	it("creates find tasks from eligible exported task targets", () => {
		const { actor, task } = fixture;
		actor.gainExp(10);

		const name = task.setTask(2);

		expect(name).toBe("烤鸡腿");
		expect(task.findType).toBe(1);
		expect(task.findId).toBe(1);
		expect(task.findName).toBe("烤鸡腿");
		expect(task.findTime).toBe(1035);
	});

	it("keeps three-task rewards inside the 20-minute grace window and clears expired rewards", () => {
		let now = 2199;
		const timedTask = new Game_Task(
			fixture.actor,
			fixture.party,
			fixture.taskData,
			{ rng: () => 0, now: () => now },
		);
		timedTask.visitTime = 1000;
		timedTask.visitReward = 90;
		timedTask.findTime = 1000;
		timedTask.findReward = 120;
		timedTask.killTime = 1000;
		timedTask.killReward = 150;

		expect(timedTask.completeTask(1)).toBe(90);
		expect(timedTask.guReward).toBe(90);
		expect(timedTask.finishFlag).toBe(true);

		now = 2200;
		expect(timedTask.completeTask(2)).toBe(0);
		expect(timedTask.guReward).toBe(0);
		expect(timedTask.completeTask(3)).toBe(0);
	});

	it("filters killed npc ids from visit and kill task candidates", () => {
		const { task } = fixture;
		expect(task.makeTaskList(1)[0][1]).toBe(12);

		task.markNpcKilled(12);

		expect(task.makeTaskList(1)[0][1]).toBe(125);
		expect(task.killedNpcIds).toEqual([12]);
	});

	it("generates wanted badman data and syncs the runtime target", () => {
		const { actor, task } = fixture;
		const temp = new Game_Temp();
		actor.gainExp(1000);
		actor.learnKungfu(11, 50);

		const badman = task.setBadman(temp);

		expect(badman).not.toBeNull();
		expect(task.wantedPlace).toBe(3);
		expect(temp.badmanPlace).toBe(3);
		expect(temp.badMan).toBe(task.wantedEventData);
		expect(task.wantedName).toBe("赵梅");
		expect(task.wantedCount).toBe(1);
		expect(task.wantedTurn).toBe(1);
		expect(task.wantedReward).toBe(80);
		expect(temp.badMan).toEqual(expect.objectContaining({
			name: "赵梅",
			x: 2,
			y: 3,
		}));
		expect(temp.badMan?.pages[0].graphic.character_name).toBe("Bad_Woman");
		expect(temp.badMan?.pages[0].list[0]).toEqual({
			code: 355,
			indent: 0,
			parameters: ["$scene=Scene_Event.new(0,198)"],
		});
		expect(badman?.name).toBe("赵梅");
		expect(badman?.gender).toBe(1);
		expect(badman?.id).toBe(198);
		expect(badman?.battler_name).toBe("NPC_Tile_03");
		expect(badman?.exp).toBe(Math.floor(actor.exp * 0.8));
		expect(badman?.hp).toBe(Math.floor(actor.maxhp * 0.8));
		expect(badman?.skill_use).toEqual([12, 14, 15, 16, 14, 0]);
		expect(badman?.skill_list[0]).toEqual([1, 40]);

		task.clearWanted(temp);

		expect(task.wantedPlace).toBe(0);
		expect(temp.badmanPlace).toBe(0);
		expect(temp.badMan).toBeNull();
	});

	it("applies tan boss rewards and advances the tan id", () => {
		const { actor, party, task } = fixture;
		actor.tanId = 1;

		const text = task.giveTanReward();

		expect(text).toBe("你得到了50000经验值。");
		expect(actor.exp).toBe(50000);
		expect(actor.tanId).toBe(2);
		expect(party.gold).toBe(0);
	});

	it("raises kungfu and maxsp for later tan rewards", () => {
		const { actor, task } = fixture;
		actor.learnKungfu(11, 50);
		const beforeSp = actor.maxsp;
		actor.tanId = 8;

		const text = task.giveTanReward();

		expect(text).toBe("你的功夫增加了3级，得到200点内力。");
		expect(actor.getKungfuLevel(11)).toBe(53);
		expect(actor.maxsp).toBe(beforeSp + 200);
		expect(actor.tanId).toBe(9);
	});

	it("checks hidden quest completion against inventory and bag fullness", () => {
		const { party, task, taskData } = fixture;
		const quest = taskData.questForNpc(2);
		if (!quest) {
			throw new Error("quest 2 not found");
		}

		party.gainItem(6, 1);
		expect(task.checkQuest(quest)).toBe(false);

		party.gainItem(6, 1);
		expect(task.checkQuest(quest)).toBe(true);
		expect(task.checkQuest(quest, true)).toBe(true);

		party.gainItem(6, 1);
		expect(task.checkQuest(quest, true)).toBe(false);
	});

	it("serializes and restores task state", () => {
		const { task } = fixture;
		task.freeWork = 2;
		task.findId = 7;
		task.finishFlag = true;
		task.markNpcKilled(12);

		const next = makeFixture().task;
		next.restore(task.toJSON());

		expect(next.freeWork).toBe(2);
		expect(next.findId).toBe(7);
		expect(next.finishFlag).toBe(true);
		expect(next.killedNpcIds).toEqual([12]);
	});

	it("ignores missing state for backward-compatible save restores", () => {
		const { task } = fixture;
		task.freeWork = 3;

		task.restore(null);
		task.restore(undefined);

		expect(task.freeWork).toBe(3);
	});
});
