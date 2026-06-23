import { beforeEach, describe, expect, it, vi } from "vitest";
import { Game_Actors } from "../../src/data/Game_Actors";
import { Game_Map } from "../../src/data/map/Game_Map";
import { Game_Party } from "../../src/data/Game_Party";
import { Game_Player } from "../../src/data/map/Game_Player";
import { Game_Screen } from "../../src/data/Game_Screen";
import { Game_SelfSwitches } from "../../src/data/Game_SelfSwitches";
import { Game_Switches } from "../../src/data/Game_Switches";
import { Game_System } from "../../src/data/Game_System";
import { Game_Temp } from "../../src/data/Game_Temp";
import { Game_Variables } from "../../src/data/Game_Variables";
import { Graphics } from "../../src/rgss/Graphics";
import { Input } from "../../src/rgss/Input";
import { Scene_Map } from "../../src/scenes/Scene_Map";
import { Scene_Study } from "../../src/scenes/Scene_Study";
import { SceneRegistry } from "../../src/scenes/scene-registry";
import { Spriteset_Map } from "../../src/systems/Spriteset_Map";
import {
	$game_actor,
	$game_party,
	$input,
	setGameActor,
	setGameActors,
	setGameMap,
	setGameParty,
	setGamePlayer,
	setGameScreen,
	setGameSelfSwitches,
	setGameSwitches,
	setGameSystem,
	setGameTemp,
	setGameVariables,
	setInput,
} from "../../src/shell/globals";
import actorsJson from "../../public/data/Actors.json";

function tap(key: string, registry: SceneRegistry): void {
	$input.injectKeyDown(key);
	registry.tick();
	$input.injectKeyUp(key);
	registry.tick();
}

function resetGlobals(): void {
	setGameSwitches(new Game_Switches());
	setGameVariables(new Game_Variables());
	setGameSelfSwitches(new Game_SelfSwitches());
	setGameSystem(new Game_System());
	setGameTemp(new Game_Temp());
	setGameScreen(new Game_Screen());
	setInput(new Input());
	const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
	setGameActors(actors);
	setGameActor(actors.get(1)!);
	setGameParty(new Game_Party(actors));
	setGamePlayer(new Game_Player());
	const map = new Game_Map();
	setGameMap(map);
	map.setup(1);
}

function startStudy(
	skillList: readonly (readonly [number, number])[],
	rng: () => number = () => 0,
): { registry: SceneRegistry; scene: Scene_Study } {
	const registry = new SceneRegistry(new Graphics(), $input);
	const scene = new Scene_Study(
		$input,
		registry,
		$game_actor,
		$game_party,
		skillList,
		undefined,
		{ rng },
	);
	registry.$scene = scene;
	registry.tick();
	return { registry, scene };
}

describe("Scene_Study", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("creates and updates the map spriteset behind the study windows", () => {
		const { registry, scene } = startStudy([[2, 10]]);
		const update = vi.spyOn(scene.spriteset, "update");

		expect(scene.spriteset).toBeInstanceOf(Spriteset_Map);
		expect(scene.spriteset.layers.length).toBeGreaterThanOrEqual(3);

		registry.tick();

		expect(update).toHaveBeenCalledTimes(1);
	});

	it("lists teacher kungfu entries and studies the selected skill", () => {
		$game_actor.gainPot(2);
		$game_party.gainGold(20);
		const { registry, scene } = startStudy([[11, 10]]);

		expect(scene.skillWindow.get_command_name(0)).toContain("读书识字");
		expect(scene.selectedStudyEntry).toEqual({ kungfuId: 11, maxLevel: 10 });

		tap("Enter", registry);

		expect($game_actor.pot).toBe(1);
		expect($game_party.gold).toBe(15);
		expect($game_actor.getKungfuLevel(11)).toBe(1);
		expect(scene.helpWindow.text).toContain("进步");
		expect(scene.confirmWindow.visible).toBe(true);
		expect(scene.confirmWindow.active).toBe(true);
		expect(scene.skillWindow.active).toBe(false);
		expect(scene.progressWindow.visible).toBe(false);
		expect(registry.graphics.frame_rate).toBe(40);
	});

	it("shows progress without opening confirm when a study step does not level up", () => {
		$game_actor.gainExp(1000);
		$game_actor.gainPot(1);
		$game_actor.learnKungfu(2, 5, 0);
		const { registry, scene } = startStudy([[2, 10]]);

		tap("Enter", registry);

		expect($game_actor.pot).toBe(0);
		expect($game_actor.getKungfuLevel(2)).toBe(5);
		expect(scene.progressWindow.visible).toBe(true);
		expect(scene.progressWindow.points).toBe(5);
		expect(scene.progressWindow.required).toBe(36);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.skillWindow.active).toBe(true);
		expect(registry.graphics.frame_rate).toBe(120);
	});

	it("continues learning from the confirm window", () => {
		$game_actor.gainPot(2);
		const { registry, scene } = startStudy([[2, 10]]);

		tap("Enter", registry);
		expect($game_actor.getKungfuLevel(2)).toBe(1);

		tap("Enter", registry);

		expect($game_actor.pot).toBe(0);
		expect($game_actor.getKungfuLevel(2)).toBe(2);
		expect(scene.confirmWindow.visible).toBe(true);
		expect(scene.skillWindow.active).toBe(false);
	});

	it("closes the confirm window without studying again when canceled", () => {
		$game_actor.gainPot(2);
		const { registry, scene } = startStudy([[2, 10]]);

		tap("Enter", registry);
		tap("Escape", registry);

		expect($game_actor.pot).toBe(1);
		expect($game_actor.getKungfuLevel(2)).toBe(1);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.skillWindow.active).toBe(true);
		expect(scene.helpWindow.text).toContain("请教");
	});

	it("does not consume pot when study gold is insufficient", () => {
		$game_actor.gainPot(1);
		const { registry, scene } = startStudy([[11, 10]]);

		tap("Enter", registry);

		expect($game_actor.pot).toBe(1);
		expect($game_actor.getKungfuLevel(11)).toBe(0);
		expect(scene.helpWindow.text).toContain("金钱不足");
	});

	it("shows a failure when the actor has no pot", () => {
		const { registry, scene } = startStudy([[2, 10]]);

		tap("Enter", registry);

		expect($game_actor.getKungfuLevel(2)).toBe(0);
		expect(scene.helpWindow.text).toContain("潜能不足");
	});

	it("returns to the map when canceled", () => {
		const { registry } = startStudy([[2, 10]]);
		registry.graphics.frame_rate = 120;

		tap("Escape", registry);

		expect(registry.$scene).toBeInstanceOf(Scene_Map);
		expect(registry.graphics.frame_rate).toBe(40);
	});
});
