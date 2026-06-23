import { beforeEach, describe, expect, it } from "vitest";
import { Game_Actors } from "../../../src/data/Game_Actors";
import { Game_Party } from "../../../src/data/Game_Party";
import { Game_Screen } from "../../../src/data/Game_Screen";
import { Game_SelfSwitches } from "../../../src/data/Game_SelfSwitches";
import { Game_Switches } from "../../../src/data/Game_Switches";
import { Game_System } from "../../../src/data/Game_System";
import { Game_Temp } from "../../../src/data/Game_Temp";
import { Game_Variables } from "../../../src/data/Game_Variables";
import { Game_Map } from "../../../src/data/map/Game_Map";
import { Game_Player } from "../../../src/data/map/Game_Player";
import { Graphics } from "../../../src/rgss/Graphics";
import { Input } from "../../../src/rgss/Input";
import { Scene_Map } from "../../../src/scenes/Scene_Map";
import { SceneRegistry } from "../../../src/scenes/scene-registry";
import { Scene_Shop } from "../../../src/scenes/shop/Scene_Shop";
import actorsJson from "../../../public/data/Actors.json";
import {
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
} from "../../../src/shell/globals";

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

describe("Scene_Shop", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("buys the selected item through the number window", () => {
		$game_party.gainGold(100);
		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, [[1, 1]]);
		registry.$scene = shop;
		registry.tick();

		tap("Enter", registry);
		expect(shop.buyWindow?.active).toBe(false);

		tap("ArrowUp", registry);
		tap("Enter", registry);

		expect($game_party.gold).toBe(40);
		expect($game_party.itemNumber(1)).toBe(2);
		expect(shop.helpWindow.text).toContain("烤鸡腿");
	});

	it("does not buy goods when gold is insufficient", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, [[2, 1]]);
		registry.$scene = shop;
		registry.tick();

		tap("Enter", registry);

		expect($game_party.gold).toBe(0);
		expect($game_party.weaponNumber(1)).toBe(0);
		expect(shop.helpWindow.text).toContain("金钱不足");
	});

	it("sells multiple item entries through the number window", () => {
		$game_party.gainItem(1, 2);
		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, []);
		registry.$scene = shop;
		registry.tick();

		tap("Enter", registry);
		expect(shop.sellWindow?.active).toBe(false);
		tap("ArrowUp", registry);
		tap("Enter", registry);

		expect($game_party.gold).toBe(42);
		expect($game_party.itemNumber(1)).toBe(0);
		expect(registry.$scene).toBeInstanceOf(Scene_Map);
	});

	it("filters unsellable inventory and equipped gear from pawn sell list", () => {
		$game_party.addActor(1);
		const actor = $game_party.actors[0];
		if (!actor) throw new Error("actor 1 not found");
		actor.equipByType("weapon", { id: 1, name: "菜刀" });
		$game_party.gainItem(19, 1);
		$game_party.gainWeapon(31, 1);
		$game_party.gainArmor(33, 1);
		$game_party.gainWeapon(1, 1);
		$game_party.gainItem(1, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, []);
		registry.$scene = shop;
		registry.tick();

		expect(shop.sellWindow?.entries.map((entry) => entry.name)).toEqual(["烤鸡腿"]);

		tap("Enter", registry);

		expect($game_party.gold).toBe(21);
		expect($game_party.itemNumber(1)).toBe(0);
		expect($game_party.itemNumber(19)).toBe(1);
		expect($game_party.weaponNumber(1)).toBe(1);
		expect($game_party.weaponNumber(31)).toBe(1);
		expect($game_party.armorNumber(33)).toBe(1);
		expect(registry.$scene).toBeInstanceOf(Scene_Map);
	});

	it("keeps an empty sell shop open without changing inventory", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, []);
		registry.$scene = shop;
		registry.tick();

		tap("Enter", registry);

		expect($game_party.gold).toBe(0);
		expect(registry.$scene).toBe(shop);
		expect(shop.helpWindow.text).toContain("没有可卖");
	});

	it("cancels number input without changing inventory", () => {
		$game_party.gainGold(100);
		const registry = new SceneRegistry(new Graphics(), $input);
		const shop = new Scene_Shop($input, registry, $game_party, [[1, 1]]);
		registry.$scene = shop;
		registry.tick();

		tap("Enter", registry);
		tap("ArrowUp", registry);
		tap("Escape", registry);

		expect($game_party.gold).toBe(100);
		expect($game_party.itemNumber(1)).toBe(0);
		expect(registry.$scene).toBe(shop);
		expect(shop.buyWindow?.active).toBe(true);
	});
});
