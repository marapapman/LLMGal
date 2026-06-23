import { beforeEach, describe, expect, it } from "vitest";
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
import { Scene_Practice } from "../../src/scenes/Scene_Practice";
import { Scene_Menu } from "../../src/scenes/menu/Scene_Menu";
import { SceneRegistry } from "../../src/scenes/scene-registry";
import {
	$game_actor,
	$game_actors,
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
import gmudTextJson from "../../public/data/GmudText.json";

const GMUD_TEXT = gmudTextJson as {
	pra_no_base: string;
};

function pressFrame(key: string, registry: SceneRegistry): void {
	$input.injectKeyDown(key);
	registry.tick();
	$input.injectKeyUp(key);
	$input.update();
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

function makePracticeReady(): void {
	$game_actor.gainExp(100_000);
	$game_actor.gainMaxSp(2_000);
	$game_actor.hp = $game_actor.maxhp;
	$game_actor.learnKungfu(2, 20);
	$game_actor.learnKungfu(12, 3);
	$game_actor.setKungfuEquipped(12, true);
}

function startPractice(): { registry: SceneRegistry; scene: Scene_Practice } {
	const registry = new SceneRegistry(new Graphics(), $input);
	const scene = new Scene_Practice($input, registry, $game_party, $game_actors);
	registry.$scene = scene;
	registry.tick();
	return { registry, scene };
}

describe("Scene_Practice", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("lists equipped practice kungfu and advances progress while practicing", () => {
		makePracticeReady();
		const { registry, scene } = startPractice();

		expect(scene.skillWindow.get_command_name(0)).toContain("八卦游身掌");
		expect(scene.selectedKungfuId).toBe(12);

		pressFrame("Enter", registry);

		expect(scene.phase).toBe("practice");
		expect(scene.skillWindow.visible).toBe(false);
		expect(scene.progressWindow.visible).toBe(true);
		expect(scene.progressWindow.points).toBe(5);
		expect(scene.progressWindow.required).toBe(16);
		expect(registry.graphics.frame_rate).toBe(120);

		registry.tick();

		expect(scene.progressWindow.points).toBe(10);
		expect($game_actor.getKungfuLevel(12)).toBe(3);
	});

	it("returns from practice phase to the command list with B", () => {
		makePracticeReady();
		const { registry, scene } = startPractice();
		pressFrame("Enter", registry);

		pressFrame("Escape", registry);

		expect(scene.phase).toBe("command");
		expect(scene.skillWindow.visible).toBe(true);
		expect(scene.skillWindow.active).toBe(true);
		expect(scene.progressWindow.visible).toBe(false);
		expect(registry.graphics.frame_rate).toBe(40);
	});

	it("shows Ruby-aligned errors without entering practice", () => {
		$game_actor.gainExp(100_000);
		$game_actor.gainMaxSp(2_000);
		$game_actor.hp = $game_actor.maxhp;
		$game_actor.learnKungfu(12, 3);
		$game_actor.setKungfuEquipped(12, true);
		const { registry, scene } = startPractice();

		pressFrame("Enter", registry);

		expect(scene.phase).toBe("command");
		expect(scene.helpWindow.visible).toBe(true);
		expect(scene.helpWindow.text).toBe(GMUD_TEXT.pra_no_base);
		expect(scene.progressWindow.visible).toBe(false);
	});

	it("returns to the menu from command phase with B", () => {
		makePracticeReady();
		const { registry } = startPractice();

		pressFrame("Escape", registry);

		expect(registry.$scene).toBeInstanceOf(Scene_Menu);
		expect(registry.graphics.frame_rate).toBe(40);
	});
});
