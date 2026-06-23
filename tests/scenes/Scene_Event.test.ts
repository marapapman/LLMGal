import { beforeEach, describe, expect, it } from "vitest";
import { Scene } from "../../src/scenes/Scene";
import { Scene_Event } from "../../src/scenes/Scene_Event";
import { Scene_Dance } from "../../src/scenes/Scene_Dance";
import { Scene_ThrowBall } from "../../src/scenes/Scene_ThrowBall";
import { Scene_Map } from "../../src/scenes/Scene_Map";
import { Scene_Study } from "../../src/scenes/Scene_Study";
import { Scene_Battle } from "../../src/scenes/battle/Scene_Battle";
import { Scene_Shop } from "../../src/scenes/shop/Scene_Shop";
import { SceneRegistry } from "../../src/scenes/scene-registry";
import { Game_Actors } from "../../src/data/Game_Actors";
import type { Game_Actor } from "../../src/data/Game_Actor";
import { Game_Party } from "../../src/data/Game_Party";
import { Game_System } from "../../src/data/Game_System";
import { Game_Temp } from "../../src/data/Game_Temp";
import { Game_Task } from "../../src/data/Game_Task";
import { Game_Switches } from "../../src/data/Game_Switches";
import { Game_Variables } from "../../src/data/Game_Variables";
import { Game_SelfSwitches } from "../../src/data/Game_SelfSwitches";
import { Game_Map } from "../../src/data/map/Game_Map";
import { Game_Player } from "../../src/data/map/Game_Player";
import { RPG_Task, type RPG_TaskData } from "../../src/data/rpg/RPG_Task";
import { Input } from "../../src/rgss/Input";
import { Graphics } from "../../src/rgss/Graphics";
import { crc32Text } from "../../src/systems/couple-network";
import { clearAllSaves, hasSave, saveGame } from "../../src/shell/save";
import actorsJson from "../../public/data/Actors.json";
import gmudSystemJson from "../../public/data/GmudSystem.json";
import gmudTextJson from "../../public/data/GmudText.json";
import taskJson from "../../public/data/GmudTask.json";
import {
	$game_actors,
	$game_map,
	$game_party,
	$game_player,
	$game_system,
	$game_task,
	$game_temp,
	$input,
	setGameActor,
	setGameActors,
	setGameMap,
	setGameParty,
	setGamePlayer,
	setGameSelfSwitches,
	setGameSystem,
	setGameSwitches,
	setGameTask,
	setGameTemp,
	setGameVariables,
	setInput,
} from "../../src/shell/globals";

const exportedNpcMenus = gmudSystemJson.menu_type as readonly (readonly string[])[];
const exportedBattleBgm = gmudSystemJson.battle_bgm as { name: string };
const exportedBossBgm = gmudSystemJson.boss_bgm as readonly { name: string }[];
const exportedHaveSchoolText = gmudTextJson.have_school as readonly string[];

function resetGlobals(): void {
	clearAllSaves();
	const globalState = globalThis as Record<string, unknown>;
	const input = new Input();
	setInput(input);
	const system = new Game_System();
	setGameSystem(system);
	globalState.__game_system = system;
	setGameTemp(new Game_Temp());
	const switches = new Game_Switches();
	setGameSwitches(switches);
	globalState.__game_switches = switches;
	const variables = new Game_Variables();
	setGameVariables(variables);
	globalState.__game_variables = variables;
	const selfSwitches = new Game_SelfSwitches();
	setGameSelfSwitches(selfSwitches);
	globalState.__game_self_switches = selfSwitches;
	const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
	setGameActors(actors);
	globalState.__game_actors = actors;
	const party = new Game_Party(actors);
	setGameParty(party);
	globalState.__game_party = party;
	const actor = actors.get(1);
	if (!actor) {
		throw new Error("actor 1 not found");
	}
	setGameActor(actor);
	setGameTask(new Game_Task(
		actor,
		party,
		new RPG_Task(taskJson as RPG_TaskData),
		{ rng: () => 0, now: () => 1000 },
	));
	setGameMap(new Game_Map());
	setGamePlayer(new Game_Player());
}

function tap(registry: SceneRegistry, code = "Enter"): void {
	$input.injectKeyDown(code);
	registry.tick();
	$input.injectKeyUp(code);
	registry.tick();
}

function helpText(scene: Scene_Event): string {
	return [scene.helpWindow.text, scene.helpWindow.text2].join("\n");
}

function runTeacherCommand(npcId: number, actor: Game_Actor): Scene_Event {
	const registry = new SceneRegistry(new Graphics(), $input);
	const scene = new Scene_Event({
		npcId,
		input: $input,
		registry,
		actor,
		party: $game_party,
	});
	registry.$scene = scene;
	registry.tick();
	scene.npcMenu.index = 3;
	tap(registry);
	return scene;
}

describe("Scene_Event", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("is a Scene and its lifecycle methods run without error", () => {
		const scene = new Scene_Event();
		expect(scene).toBeInstanceOf(Scene);

		scene.start();
		scene.update();
		scene.dispose();
	});

	it("handles non-NPC item pickup events and returns to the map", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 1,
			npcId: 1,
			eventNumber: 2,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect($game_party.itemNumber(1)).toBe(2);
		expect(scene.helpWindow.text).toContain("烤鸡腿");

		tap(registry);

		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("handles non-NPC weapon and armor pickup events", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const weaponScene = new Scene_Event({
			eventType: 2,
			npcId: 1,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = weaponScene;
		registry.tick();

		expect($game_party.weaponNumber(1)).toBe(1);
		expect(weaponScene.helpWindow.text).toContain("菜刀");

		tap(registry);
		const armorScene = new Scene_Event({
			eventType: 3,
			npcId: 1,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = armorScene;
		registry.tick();

		expect($game_party.armorNumber(1)).toBe(1);
		expect(armorScene.helpWindow.text).toContain("黑衣");
	});

	it("handles non-NPC drink water events", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainHp(-actor.hp + 10);
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 5,
			input: $input,
			registry,
			actor,
		});
		registry.$scene = scene;
		registry.tick();

		expect(actor.hp).toBe(actor.maxhp);
		expect(scene.helpWindow.text).toContain("井水");
	});

	it("handles non-NPC game hall menu cancellation", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 6,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(10);
		expect(helpText(scene)).toContain("山顶");
		expect(scene.confirmWindow.visible).toBe(true);

		tap(registry);
		expect(helpText(scene)).toContain("游戏厅");
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.gameWindow.visible).toBe(true);

		scene.gameWindow.index = 2;
		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("opens the dance mini-game from the non-NPC game hall", async () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 6,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		scene.gameWindow.index = 0;
		tap(registry);
		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Dance) {
				break;
			}
		}

		expect(registry.$scene).toBeInstanceOf(Scene_Dance);
	});

	it("opens the throw-ball mini-game from the non-NPC game hall", async () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 6,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		scene.gameWindow.index = 1;
		tap(registry);
		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_ThrowBall) {
				break;
			}
		}

		expect(registry.$scene).toBeInstanceOf(Scene_ThrowBall);
	});

	it("handles non-NPC fishing success events", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.equip(1, { id: 31, name: "钓竿" });
		actor.hp = actor.maxhp;
		$game_party.gainItem(18, 1);
		const beforeHp = actor.hp;
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 4,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0.25,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(7);
		expect(actor.hp).toBe(beforeHp - 40);
		expect(helpText(scene)).toContain("开始钓鱼");

		tap(registry);
		expect(helpText(scene)).toContain("有了");
		expect($game_party.itemNumber(17)).toBe(0);

		tap(registry);
		expect($game_party.itemNumber(17)).toBe(1);
		expect(helpText(scene)).toContain("鱼放进鱼篓");

		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("handles non-NPC fishing without a pole", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 4,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0.25,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(3);
		expect(helpText(scene)).toContain("钓竿");
		expect($game_party.itemNumber(17)).toBe(0);
	});

	it("handles non-NPC free work rewards", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.hp = actor.maxhp;
		const beforeHp = actor.hp;
		$game_task.freeWork = 2;
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 7,
			npcId: 2,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(8);
		expect(helpText(scene)).toContain("挑水");
		expect(actor.hp).toBe(beforeHp - 40);
		expect($game_task.freeWork).toBe(0);
		expect(actor.exp).toBe(20);
		expect(actor.pot).toBe(10);
		expect($game_party.gold).toBe(50);

		for (let i = 0; i < 6; i += 1) {
			tap(registry);
		}
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("handles non-NPC free work when stamina is too low", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.hp = 30;
		$game_task.freeWork = 1;
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 7,
			npcId: 1,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(3);
		expect($game_task.freeWork).toBe(0);
		expect(actor.hp).toBe(30);
		expect(helpText(scene)).toContain("累");
	});

	it("handles non-NPC wanted board events", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		const registry = new SceneRegistry(new Graphics(), $input);
		const cleanBoard = new Scene_Event({
			eventType: 9,
			input: $input,
			registry,
			actor,
		});
		registry.$scene = cleanBoard;
		registry.tick();

		expect(helpText(cleanBoard)).toContain("治安良好");

		tap(registry);
		$game_task.wantedPlace = 3;
		$game_task.wantedName = "赵梅";
		const wantedBoard = new Scene_Event({
			eventType: 9,
			input: $input,
			registry,
			actor,
		});
		registry.$scene = wantedBoard;
		registry.tick();

		expect(helpText(wantedBoard)).toContain("赵梅");
		expect(helpText(wantedBoard)).toContain("出没地点");

		tap(registry);
		actor.morals = 80;
		actor.name = "小恶人";
		const badActorBoard = new Scene_Event({
			eventType: 9,
			input: $input,
			registry,
			actor,
		});
		registry.$scene = badActorBoard;
		registry.tick();

		expect(helpText(badActorBoard)).toContain("小恶人");
	});

	it("handles non-NPC drink wine events", () => {
		$game_party.gainItem(16, 1);
		$game_task.wantedTime = 20000;
		$game_task.stoneTime = 30000;
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 11,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect($game_party.itemNumber(16)).toBe(0);
		expect($game_task.wantedTime).toBe(9200);
		expect($game_task.stoneTime).toBe(19200);
		expect(helpText(scene)).toContain("ZZZ");

		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("returns to the map when drinking wine without wine", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 11,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("handles non-NPC tan map transfer events", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 13,
			npcId: 59,
			eventNumber: 0,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(registry.$scene?.sceneName).toBe("Scene_Map");
		expect($game_map.mapId).toBe(59);
		expect($game_player.x).toBe(16);
		expect($game_player.y).toBe(7);
	});

	it("handles non-NPC boss events and starts battle after dialogue", async () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.morals = 160;
		$game_party.addActor(1);
		const mapBgm = { name: "MapTheme", volume: 90, pitch: 100 };
		$game_system.bgmPlay(mapBgm);
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 8,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(8);
		expect(helpText(scene)).toContain("没想到吧");

		for (let i = 0; i < 6; i += 1) {
			tap(registry);
		}
		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Battle) {
				break;
			}
		}

		expect($game_temp.bossBattle).toBe(true);
		expect($game_temp.battleTroopId).toBe(196);
		expect(($game_temp.mapBgm as { name?: string } | null)?.name).toBe(mapBgm.name);
		expect($game_system.playingBgm?.name).toBe(exportedBossBgm[1]?.name);
		expect(registry.$scene).toBeInstanceOf(Scene_Battle);
		const battle = registry.$scene as Scene_Battle;
		expect(battle.troop.enemies[0]?.id).toBe(196);
	});

	it("handles non-NPC suicide events without rope", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 10,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(3);
		expect(helpText(scene)).toContain("上吊自杀");

		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("clears saves and returns to title when suicide is confirmed", async () => {
		$game_party.gainWeapon(5, 1);
		expect(saveGame(1)).toBe(true);
		expect(hasSave(1)).toBe(true);
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 10,
			input: $input,
			registry,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(9);
		tap(registry);
		expect(helpText(scene)).toContain("永远删除");
		expect(scene.confirmWindow.visible).toBe(true);

		tap(registry);
		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene?.sceneName === "Scene_Title") {
				break;
			}
		}

		expect(hasSave(1)).toBe(false);
		expect(registry.$scene?.sceneName).toBe("Scene_Title");
	});

	it("opens Scene_Study from a teacher's study command", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.teacherId = 39;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(3)).toBe("请教");
		scene.npcMenu.index = 3;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBeInstanceOf(Scene_Study);
		const study = registry.$scene as Scene_Study;
		expect(study.selectedStudyEntry).toEqual({ kungfuId: 2, maxLevel: 60 });
	});

	it("uses exported Ruby NPC menu_type labels", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const commandNames = (npcId: number, expected: readonly string[]): string[] => {
			const registry = new SceneRegistry(new Graphics(), $input);
			const scene = new Scene_Event({
				npcId,
				input: $input,
				registry,
				actor,
				party: $game_party,
			});
			registry.$scene = scene;
			registry.tick();
			return Array.from(
				{ length: expected.length },
				(_entry, index) => scene.npcMenu.get_command_name(index),
			);
		};

		expect(commandNames(2, exportedNpcMenus[0])).toEqual(exportedNpcMenus[0]);
		expect(commandNames(1, exportedNpcMenus[1])).toEqual(exportedNpcMenus[1]);
		expect(commandNames(39, exportedNpcMenus[2])).toEqual(exportedNpcMenus[2]);

		actor.teacherId = 39;
		expect(commandNames(39, exportedNpcMenus[3])).toEqual(exportedNpcMenus[3]);
	});

	it("keeps Duxing Daxia study locked until enough exp is earned", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 7,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 3;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.helpWindow.text).toContain("攒够经验");
	});

	it("opens Scene_Study from the couple study command", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.setCoupleKungfuList([[12, 80], [43, 120]]);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(0)).toBe("请教");

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBeInstanceOf(Scene_Study);
		const study = registry.$scene as Scene_Study;
		expect(study.selectedStudyEntry).toEqual({ kungfuId: 12, maxLevel: 80 });
	});

	it("starts couple accept mode when study list is empty", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(0)).toBe("请教");

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.marryStep).toBe(5);
		expect(scene.npcMenu.visible).toBe(false);
		expect(scene.helpWindow.text).toContain("等待对方操作");
	});

	it("starts and cancels couple teach mode", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 1;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(scene.marryStep).toBe(2);
		expect(scene.npcMenu.visible).toBe(false);
		expect(scene.helpWindow.text).toContain("请输入对方IP地址");

		$input.injectKeyDown("Escape");
		registry.tick();

		expect(scene.marryStep).toBe(3);
		expect(scene.helpWindow.text).toContain("取消连接");
	});

	it("starts couple accept mode from the accept command", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 2;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(scene.marryStep).toBe(5);
		expect(scene.npcMenu.visible).toBe(false);
		expect(scene.helpWindow.text).toContain("等待对方操作");
	});

	it("accepts a couple kungfu list from the network protocol", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 2;

		tap(registry);
		expect(scene.marryStep).toBe(5);

		scene.receiveCoupleNetworkMessage("kf_list|12080|22060");
		registry.tick();

		expect(actor.coupleKungfuList).toEqual([
			[12, 80],
			[22, 60],
		]);
		expect(scene.coupleSentMessages).toEqual(["kf_list", "success"]);
		expect(helpText(scene)).toContain("接受成功");
		expect(scene.marryStep).toBe(3);

		tap(registry);
		expect(registry.$scene).toBeInstanceOf(Scene_Map);
	});

	it("verifies couple player crc before requesting the kungfu list", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		const key = 634488500;
		const nameCrc = 9001;
		actor.marryCrc = ["测试对象", crc32Text(String(nameCrc), key), nameCrc, key];

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 2;

		tap(registry);
		expect(scene.marryStep).toBe(5);
		expect(scene.coupleSentMessages).toEqual(["request_player_crc"]);

		scene.receiveCoupleNetworkMessage(`player_crc|${nameCrc}|${key}`);
		registry.tick();

		expect(scene.coupleSentMessages).toEqual(["request_player_crc"]);
		expect(actor.coupleKungfuList).toEqual([]);

		registry.tick();

		expect(scene.coupleSentMessages).toEqual(["request_player_crc", "kf_list"]);

		scene.receiveCoupleNetworkMessage("kf_list|12080");
		registry.tick();

		expect(actor.coupleKungfuList).toEqual([[12, 80]]);
		expect(scene.coupleSentMessages).toEqual([
			"request_player_crc",
			"kf_list",
			"success",
		]);
		expect(helpText(scene)).toContain("接受成功");
		expect(scene.marryStep).toBe(3);
	});

	it("rejects couple accept mode when player crc does not match", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		const key = 634488500;
		const nameCrc = 9001;
		actor.marryCrc = ["测试对象", crc32Text(String(nameCrc), key), nameCrc, key];

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 2;

		tap(registry);
		scene.receiveCoupleNetworkMessage(`player_crc|${nameCrc + 1}|${key}`);
		registry.tick();

		expect(actor.coupleKungfuList).toEqual([]);
		expect(scene.coupleSentMessages).toEqual(["request_player_crc", "error_player"]);
		expect(helpText(scene)).toContain("你爱人根本就不是这个人");
		expect(scene.marryStep).toBe(3);
	});

	it("sends learned kungfu through the couple teach protocol", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		actor.learnKungfu(12, 80);
		actor.learnKungfu(22, 60);

		const sent: string[] = [];
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
			coupleNetwork: {
				receive: () => null,
				send: (message) => sent.push(message),
			},
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 1;

		tap(registry);
		expect(scene.marryStep).toBe(2);

		scene.receiveCoupleNetworkMessage("kf_list");
		registry.tick();

		expect(scene.coupleSentMessages).toEqual(["kf_list|12080|22060"]);
		expect(sent).toEqual(["kf_list|12080|22060"]);

		scene.receiveCoupleNetworkMessage("success");
		registry.tick();

		expect(helpText(scene)).toContain("传授成功");
		expect(scene.marryStep).toBe(3);
	});

	it("sends player crc through the couple teach protocol", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		actor.marryCrc = ["测试对象", 2719688072, 9001, 634488500];

		const sent: string[] = [];
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 100000,
			input: $input,
			registry,
			actor,
			party: $game_party,
			coupleNetwork: {
				receive: () => null,
				send: (message) => sent.push(message),
			},
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 1;

		tap(registry);
		scene.receiveCoupleNetworkMessage("request_player_crc");
		registry.tick();

		expect(scene.coupleSentMessages).toEqual(["player_crc|9001|634488500"]);
		expect(sent).toEqual(["player_crc|9001|634488500"]);
		expect(scene.marryStep).toBe(2);
	});

	it("shows NPC-specific talk from the talk command and returns to the map", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 1,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(0)).toBe("交谈");

		tap(registry);

		expect(registry.$scene).toBe(scene);
		expect(scene.npcMenu.visible).toBe(false);
		expect(scene.talkStep).toBe(1);
		expect(scene.helpWindow.text).toContain("吃豆腐");

		tap(registry);

		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("completes a hidden quest from NPC talk confirmation", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainItem(6, 2);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 2,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		expect(scene.helpWindow.text).toContain("糖葫芦");

		tap(registry);

		expect(scene.talkStep).toBe(2);
		expect(scene.confirmWindow.visible).toBe(true);
		expect(scene.helpWindow.text).toContain("换了吧");

		tap(registry);

		expect($game_party.itemNumber(6)).toBe(0);
		expect($game_party.armorNumber(2)).toBe(1);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("糖葫芦真好吃");
	});

	it("assigns a village chief visit task from talk", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainExp(10);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 6,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.visitId).toBe(12);
		expect($game_task.visitName).not.toBe("");
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("请速去拜见");
		expect(scene.helpWindow.text).toContain($game_task.visitName);
	});

	it("completes the old woman find-item task from talk confirmation", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_task.findType = 1;
		$game_task.findId = 1;
		$game_task.findName = "烤鸡腿";
		$game_task.findReward = 123;
		$game_party.gainItem(1, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 10,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect(scene.talkStep).toBe(4);
		expect(scene.confirmWindow.visible).toBe(true);
		expect(scene.helpWindow.text).toContain("使用烤鸡腿完成任务吗");

		tap(registry);

		expect($game_party.itemNumber(1)).toBe(0);
		expect($game_task.findType).toBe(0);
		expect($game_task.findId).toBe(0);
		expect($game_task.guReward).toBe(123);
		expect($game_task.finishFlag).toBe(true);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("你完成了任务");
	});

	it("clears old woman find-item rewards when the task is more than 20 minutes late", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_task.findType = 1;
		$game_task.findId = 1;
		$game_task.findName = "烤鸡腿";
		$game_task.findTime = -300;
		$game_task.findReward = 123;
		$game_party.gainItem(1, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 10,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		tap(registry);

		expect($game_task.guReward).toBe(0);
		expect($game_task.finishFlag).toBe(true);
	});

	it("claims completed task rewards from Gu Yanwu talk", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_task.finishFlag = true;
		$game_task.guReward = 100;
		const beforeExp = actor.exp;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 31,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.finishFlag).toBe(false);
		expect(actor.exp).toBe(beforeExp + 100);
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("你被奖励了");
		expect(scene.helpWindow.text).toContain("100 点实战经验");
	});

	it("shows zero reward text for expired Gu Yanwu rewards", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_task.finishFlag = true;
		$game_task.guReward = 0;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 31,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.finishFlag).toBe(false);
		expect(scene.helpWindow.text).toContain("0 点实战经验");
	});

	it("assigns a wanted badman task from catcher talk", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainExp(1000);
		actor.learnKungfu(11, 50);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 3,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.wantedPlace).toBe(3);
		expect($game_temp.badmanPlace).toBe(3);
		expect($game_temp.badMan).toEqual(expect.objectContaining({
			name: "赵梅",
			x: 2,
			y: 3,
		}));
		expect($game_temp.badMan?.pages[0].graphic.character_name).toBe("Bad_Woman");
		expect($game_temp.badMan?.pages[0].list[0].parameters).toEqual([
			"$scene=Scene_Event.new(0,198)",
		]);
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("赵梅");
		expect(scene.helpWindow.text).toContain("平安镇西");
	});

	it("rejects wanted badman tasks when the actor is already evil", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.morals = 0;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 3,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.wantedPlace).toBe(0);
		expect(scene.helpWindow.text).toContain("通缉犯");
	});

	it("keeps the current wanted badman task before it expires", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_task.wantedPlace = 3;
		$game_task.wantedName = "赵梅";
		$game_task.wantedTime = 900;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 3,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.wantedPlace).toBe(3);
		expect(scene.helpWindow.text).toContain("收服赵梅");
	});

	it("rejects Ping Yizhi kill tasks for a good actor", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 26,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.killId).toBe(0);
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("伪君子");
	});

	it("assigns a Ping Yizhi kill task from talk", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.morals = 0;
		actor.gainExp(10);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 26,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_task.killId).toBe(12);
		expect($game_task.killName).not.toBe("");
		expect(scene.talkStep).toBe(3);
		expect(scene.helpWindow.text).toContain("阳寿已尽");
		expect(scene.helpWindow.text).toContain($game_task.killName);
	});

	it("opens Scene_Shop from a merchant trade command", async () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 1,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(3)).toBe("交易");
		scene.npcMenu.index = 3;

		$input.injectKeyDown("Enter");
		registry.tick();

		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Shop) {
				break;
			}
		}

		expect(registry.$scene).toBeInstanceOf(Scene_Shop);
		const shop = registry.$scene as Scene_Shop;
		expect(shop.buyWindow?.selectedGood?.id).toBe(7);
	});

	it("does not open a pawn shop when the actor has no sellable inventory", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainItem(19, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 11,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(3)).toBe("交易");
		scene.npcMenu.index = 3;

		tap(registry);

		expect(registry.$scene).toBe(scene);
		expect(helpText(scene)).toContain("没有可卖的物品");
		expect($game_party.itemNumber(19)).toBe(1);
	});

	it("shows NPC status from the inspect command", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 1,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(1)).toBe("查看");
		scene.npcMenu.index = 1;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(scene.npcMenu.visible).toBe(false);
		expect(scene.statusWindow.visible).toBe(true);
		expect(scene.statusLines).toEqual([
			"潘小莲看起来约30多岁",
			"武艺看起来不足挂齿",
			"出手似乎极轻",
			"带着： 粉红绸衫 绣花小鞋 ",
			"潘小莲开了家豆腐店，别看她年过三十可风韵",
			"犹存，不少人想吃她的豆腐呢。",
			"",
			"",
			"",
		]);
	});

	it("uses Ruby level labels and weapon equipment for teacher NPC status", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(1)).toBe("查看");
		scene.npcMenu.index = 1;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(scene.statusLines[0]).toBe("商宝震看起来约20多岁");
		expect(scene.statusLines[1]).toBe("武艺看起来半生不熟");
		expect(scene.statusLines[2]).toBe("出手似乎不轻");
		expect(scene.statusLines[3]).toBe("带着： 钢刀 布衣 ");
	});

	it("sets teacher and class after a successful apprentice command", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gender = 0;
		actor.classId = 0;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(3)).toBe("拜师");
		scene.npcMenu.index = 3;

		tap(registry);

		expect(actor.teacherId).toBe(39);
		expect(actor.classId).toBe(1);
		expect(scene.talkStep).toBe(8);
		expect(helpText(scene)).toContain("我爹的功夫");
		expect(helpText(scene)).toContain("学会三成");

		tap(registry);
		expect(helpText(scene)).toContain("磕了四个");
		expect(helpText(scene)).toContain("响头");

		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("uses exported Ruby apprentice text for higher-rank teachers", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gender = 0;
		actor.classId = 0;
		actor.gainMaxSp(500);
		actor.learnKungfu(16, 50);
		actor.learnKungfu(14, 50);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 44,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(3)).toBe("拜师");
		scene.npcMenu.index = 3;

		tap(registry);

		expect(actor.teacherId).toBe(44);
		expect(actor.classId).toBe(1);
		expect(scene.talkStep).toBe(8);
		expect(helpText(scene)).toContain("亲授你功夫");
		expect(helpText(scene)).toContain("宝震就是师兄弟");

		tap(registry);
		expect(scene.helpWindow.text).toContain("向商剑鸣");
	});

	it("checks apprentice face requirements from actor runtime attributes", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gender = 1;
		actor.classId = 0;
		$game_party.addActor(1);

		const rejected = runTeacherCommand(59, actor);
		expect(rejected.helpWindow.text).toContain("美貌如花");

		actor.restore({ baseFace: 25 });
		const nextFailure = runTeacherCommand(59, actor);
		expect(nextFailure.helpWindow.text).toContain("读书识字基础不够");
	});

	it("checks apprentice agility requirements from GMUD agility attributes", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.classId = 0;
		$game_party.addActor(1);

		const rejected = runTeacherCommand(123, actor);
		expect(rejected.helpWindow.text).toContain("资质似乎不宜");

		actor.restore({ baseAgi: 22 });
		const accepted = runTeacherCommand(123, actor);
		expect(actor.teacherId).toBe(123);
		expect(actor.classId).toBe(6);
		expect(accepted.helpWindow.text).toContain("跟著我勤加练习");
	});

	it("checks apprentice constitution requirements from GMUD bon attributes", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.classId = 0;
		actor.gainMaxSp(1200);
		$game_party.addActor(1);

		const rejected = runTeacherCommand(111, actor);
		expect(rejected.helpWindow.text).toContain("根骨太差");

		actor.restore({ baseBon: 32 });
		const accepted = runTeacherCommand(111, actor);
		expect(actor.teacherId).toBe(111);
		expect(actor.classId).toBe(6);
		expect(accepted.helpWindow.text).toContain("很好，你多加努力");
	});

	it("checks apprentice magic power requirements from actor maxmp", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.classId = 0;
		actor.restore({ baseInt: 40 });
		$game_party.addActor(1);

		const rejected = runTeacherCommand(144, actor);
		expect(rejected.helpWindow.text).toContain("法力修为不足");

		actor.gainMaxMp(1500);
		const accepted = runTeacherCommand(144, actor);
		expect(actor.teacherId).toBe(144);
		expect(actor.classId).toBe(8);
		expect(accepted.helpWindow.text).toContain("茅山功夫法力无边");
	});

	it("rejects apprentice command when actor already has another school", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.classId = 2;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 3;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(actor.teacherId).toBe(0);
		expect(actor.classId).toBe(2);
		expect(scene.helpWindow.text).toBe(exportedHaveSchoolText[1]);
	});

	it("rejects apprentice command when actor founded a custom school", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.classId = 9;
		$game_party.addActor(1);

		const scene = runTeacherCommand(39, actor);

		expect(actor.teacherId).toBe(0);
		expect(actor.classId).toBe(9);
		expect(scene.helpWindow.text).toBe(exportedHaveSchoolText[0]);
	});

	it("rejects apprentice command when teacher requirements are not met", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gender = 1;
		actor.classId = 0;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();
		scene.npcMenu.index = 3;

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(actor.teacherId).toBe(0);
		expect(actor.classId).toBe(0);
		expect(scene.helpWindow.text).toContain("传男不传女");
	});

	it("opens Scene_Battle from the battle command", async () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_temp.menuCalling = true;
		$game_temp.menuBeep = true;
		const mapBgm = { name: "MapTheme", volume: 90, pitch: 100 };
		$game_system.bgmPlay(mapBgm);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 39,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.npcMenu.get_command_name(2)).toBe("战斗");
		scene.npcMenu.index = 2;

		$input.injectKeyDown("Enter");
		registry.tick();

		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Battle) {
				break;
			}
		}

		expect($game_temp.menuCalling).toBe(false);
		expect($game_temp.menuBeep).toBe(false);
		expect($game_temp.battleTroopId).toBe(39);
		expect(($game_temp.mapBgm as { name?: string } | null)?.name).toBe(mapBgm.name);
		expect($game_system.playingBgm?.name).toBe(exportedBattleBgm.name);
		expect(registry.$scene).toBeInstanceOf(Scene_Battle);
		const battle = registry.$scene as Scene_Battle;
		expect(battle.phase).toBe("input");
		expect(battle.troop.enemies[0]?.id).toBe(39);
	});

	it("opens the sword challenge from Gan Jiang's talk branch", async () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainExp(150000);
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 148,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect(scene.helpWindow.text).toContain("铸剑师");
		expect(scene.confirmWindow.visible).toBe(true);

		tap(registry);

		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Battle) {
				break;
			}
		}

		expect($game_temp.battleTroopId).toBe(149);
		expect(registry.$scene).toBeInstanceOf(Scene_Battle);
		const battle = registry.$scene as Scene_Battle;
		expect(battle.phase).toBe("sword_message");
		expect(battle.troop.enemies[0]?.id).toBe(149);
	});

	it("transfers to Sword Valley from Gan Jiang after the sword challenge is passed", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainExp(150000);
		actor.swordBattle = true;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			npcId: 148,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect(scene.helpWindow.text).toContain("铸剑谷随时对你开放");

		tap(registry);

		expect(registry.$scene).toBeInstanceOf(Scene_Map);
		expect($game_map.mapId).toBe(67);
		expect($game_player.x).toBe(9);
		expect($game_player.y).toBe(11);
	});

	it("transfers into the Peach Blossom house by room level", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.haveNewHome = true;
		actor.roomLevel = 2;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 16,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(registry.$scene).toBeInstanceOf(Scene_Map);
		expect($game_map.mapId).toBe(68);
		expect($game_player.x).toBe(10);
		expect($game_player.y).toBe(12);
	});

	it("returns to Peach Blossom Valley when the actor already has a home", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.haveNewHome = true;
		actor.roomLevel = 1;
		$game_party.addActor(1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 15,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(12);
		expect(helpText(scene)).toContain("桃花源山");
		expect(scene.confirmWindow.visible).toBe(true);

		tap(registry);
		expect(helpText(scene)).toContain("爬上了山顶");

		tap(registry);
		expect(helpText(scene)).toContain("脚印");

		tap(registry);
		expect(helpText(scene)).toContain("山谷");

		tap(registry);
		expect(helpText(scene)).toContain("老管家");

		tap(registry);
		expect(helpText(scene)).toContain("预备茶");

		tap(registry);
		expect(registry.$scene).toBeInstanceOf(Scene_Map);
		expect($game_map.mapId).toBe(57);
		expect($game_player.x).toBe(9);
		expect($game_player.y).toBe(13);
	});

	it("starts the mountain king battle after finding Peach Blossom Valley for the first time", async () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.haveNewHome = false;
		$game_party.addActor(1);
		const rolls = [
			0.99,
			0.5, 0.5,
			0.5, 0.5,
			0.5, 0.5,
			0.5, 0.5,
			0.5, 0.5,
		];

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 15,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => rolls.shift() ?? 0.5,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		expect(helpText(scene)).toContain("爬上了山顶");

		tap(registry);
		expect(helpText(scene)).toContain("出口");

		for (let step = 0; step < 5; step += 1) {
			tap(registry);
			if (step < 4) {
				expect(helpText(scene)).toContain("脚印");
				tap(registry);
				expect(helpText(scene)).toContain("出口");
			}
		}
		expect(helpText(scene)).toContain("山谷");

		tap(registry);
		expect(helpText(scene)).toContain("兔崽子");

		tap(registry);
		for (let i = 0; i < 20; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			registry.tick();
			if (registry.$scene instanceof Scene_Battle) {
				break;
			}
		}

		expect(registry.$scene).toBeInstanceOf(Scene_Battle);
		const battle = registry.$scene as Scene_Battle;
		expect(battle.troop.enemies[0]?.id).toBe(162);
	});

	it("handles the first non-NPC make sword type selection", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.swordType = -1;
		actor.inputName = false;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 14,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(11);
		expect(helpText(scene)).toContain("铸剑谷");
		expect(scene.swordWindow.visible).toBe(true);

		scene.swordWindow.index = 1;
		tap(registry);

		expect(actor.swordType).toBe(1);
		expect(actor.inputName).toBe(true);
		expect(scene.swordWindow.visible).toBe(false);
		expect(helpText(scene)).toContain("正在铸造");

		tap(registry);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("checks experience before reforging a custom sword", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.swordType = 0;
		actor.swordName = "青锋";
		actor.swordTimes = 1;
		actor.inputName = false;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 14,
			input: $input,
			registry,
			actor,
			party: $game_party,
		});
		registry.$scene = scene;
		registry.tick();

		expect(scene.talkStep).toBe(11);
		expect(helpText(scene)).toContain("青锋");
		expect(scene.confirmWindow.visible).toBe(true);

		tap(registry);

		expect(helpText(scene)).toContain("江湖历练");
		expect(scene.confirmWindow.visible).toBe(false);
		expect($game_party.gold).toBe(0);
	});

	it("reforges a custom sword without renaming", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.swordType = 0;
		actor.swordName = "青锋";
		actor.swordTimes = 1;
		actor.inputName = false;
		actor.gainExp(300000);
		$game_party.gainGold(150000);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 14,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0.5,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);

		expect($game_party.gold).toBe(0);
		expect(actor.sword1).toBeGreaterThan(0);
		expect(helpText(scene)).toContain("铸造成功");
		expect(scene.confirmWindow.visible).toBe(true);

		scene.confirmWindow.index = 1;
		tap(registry);

		expect(actor.swordTimes).toBe(2);
		expect(actor.inputName).toBe(false);
		expect($game_party.weaponNumber(31)).toBe(1);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});

	it("keeps the sword naming window open for an empty custom sword name", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.swordType = 0;
		actor.swordName = "青锋";
		actor.swordTimes = 1;
		actor.inputName = false;
		actor.gainExp(300000);
		$game_party.gainGold(150000);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 14,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0.5,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		tap(registry);

		expect(scene.nameWindow.visible).toBe(true);
		expect(helpText(scene)).toContain("自制武器名称");

		scene.nameWindow.index = 1;
		tap(registry);

		expect(helpText(scene)).toContain("输入错误");
		expect(scene.nameWindow.visible).toBe(true);
		expect(actor.swordName).toBe("青锋");
		expect($game_party.weaponNumber(31)).toBe(0);
	});

	it("renames a reforged custom sword and adds the custom weapon", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.swordType = 0;
		actor.swordName = "青锋";
		actor.swordTimes = 1;
		actor.inputName = false;
		actor.gainExp(300000);
		$game_party.gainGold(150000);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Event({
			eventType: 14,
			input: $input,
			registry,
			actor,
			party: $game_party,
			rng: () => 0.5,
		});
		registry.$scene = scene;
		registry.tick();

		tap(registry);
		tap(registry);
		for (const code of ["KeyH", "KeyE", "KeyR", "KeyO"]) {
			tap(registry, code);
		}

		expect(scene.nameWindow.get_command_name(0)).toBe("名称：HERO");

		scene.nameWindow.index = 1;
		tap(registry);

		expect(actor.swordName).toBe("HERO");
		expect(actor.inputName).toBe(false);
		expect(actor.swordTimes).toBe(2);
		expect($game_party.weaponNumber(31)).toBe(1);
		expect(registry.$scene?.sceneName).toBe("Scene_Map");
	});
});
