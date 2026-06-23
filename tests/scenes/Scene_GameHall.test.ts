import { beforeEach, describe, expect, it } from "vitest";
import { Game_Map } from "../../src/data/map/Game_Map";
import { Game_Player } from "../../src/data/map/Game_Player";
import { Graphics } from "../../src/rgss/Graphics";
import { Input } from "../../src/rgss/Input";
import { Scene_Dance } from "../../src/scenes/Scene_Dance";
import { Scene_Map } from "../../src/scenes/Scene_Map";
import { Scene_ThrowBall } from "../../src/scenes/Scene_ThrowBall";
import { SceneRegistry } from "../../src/scenes/scene-registry";
import {
	$game_party,
	initGlobals,
	setGameMap,
	setGamePlayer,
	setInput,
} from "../../src/shell/globals";

function tap(registry: SceneRegistry, input: Input, code: string): void {
	input.injectKeyDown(code);
	registry.tick();
	input.injectKeyUp(code);
	registry.tick();
}

describe("game hall scenes", () => {
	beforeEach(() => {
		initGlobals();
		const map = new Game_Map();
		map.setup(1);
		setGameMap(map);
		const player = new Game_Player();
		player.moveto(0, 0);
		setGamePlayer(player);
		$game_party.addActor(1);
	});

	it("scores dance steps and returns to the map on a wrong step", () => {
		const input = new Input();
		setInput(input);
		const registry = new SceneRegistry(new Graphics(), input);
		const actor = $game_party.actors[0];
		if (!actor) throw new Error("actor 1 not found");
		actor.dance = 0;
		const scene = new Scene_Dance(registry.graphics, input, registry, actor, undefined, () => 0);

		registry.$scene = scene;
		registry.tick();

		expect(scene.currentDirection).toBe(1);
		tap(registry, input, "ArrowUp");

		expect(scene.score).toBe(3);
		expect(actor.dance).toBe(3);

		const wrongKey = scene.currentDirection === 1 ? "ArrowDown" : "ArrowUp";
		tap(registry, input, wrongKey);

		expect(registry.$scene).toBeInstanceOf(Scene_Map);
	});

	it("scores throw-ball hits and returns to the map on cancel", () => {
		const input = new Input();
		setInput(input);
		const registry = new SceneRegistry(new Graphics(), input);
		const actor = $game_party.actors[0];
		if (!actor) throw new Error("actor 1 not found");
		actor.ball = 0;
		const scene = new Scene_ThrowBall(registry.graphics, input, registry, actor, undefined, () => 0);

		registry.$scene = scene;
		registry.tick();

		tap(registry, input, "Enter");
		expect(scene.step).toBe(2);

		tap(registry, input, "Enter");
		expect(scene.score).toBe(10);
		expect(actor.ball).toBe(10);

		tap(registry, input, "Escape");
		expect(registry.$scene).toBeInstanceOf(Scene_Map);
	});
});
