import { describe, it, expect, beforeEach } from "vitest";
import { Input } from "../../../src/rgss/Input";
import { Graphics } from "../../../src/rgss/Graphics";
import { Game_System } from "../../../src/data/Game_System";
import { Game_Temp } from "../../../src/data/Game_Temp";
import { Game_Switches } from "../../../src/data/Game_Switches";
import { Game_Variables } from "../../../src/data/Game_Variables";
import { Game_SelfSwitches } from "../../../src/data/Game_SelfSwitches";
import { Game_Screen } from "../../../src/data/Game_Screen";
import { Game_Actors } from "../../../src/data/Game_Actors";
import { Game_Party } from "../../../src/data/Game_Party";
import { Game_Map } from "../../../src/data/map/Game_Map";
import { Game_Player } from "../../../src/data/map/Game_Player";
import { SceneRegistry } from "../../../src/scenes/scene-registry";
import { Scene_Item } from "../../../src/scenes/menu/Scene_Item";
import { Scene_Study } from "../../../src/scenes/Scene_Study";
import actorsJson from "../../../public/data/Actors.json";
import itemsJson from "../../../public/data/Items.json";
import weaponsJson from "../../../public/data/Weapons.json";
import gmudWeaponsJson from "../../../public/data/GmudWeapon.json";
import armorsJson from "../../../public/data/Armors.json";
import gmudSystemJson from "../../../public/data/GmudSystem.json";
import gmudTextJson from "../../../public/data/GmudText.json";
import {
	$game_actors,
	$game_party,
	$game_system,
	$input,
	setGameSystem,
	setGameTemp,
	setGameSwitches,
	setGameVariables,
	setGameSelfSwitches,
	setGameScreen,
	setGameActors,
	setGameParty,
	setGameMap,
	setGamePlayer,
	setInput,
} from "../../../src/shell/globals";

const exportedGmudText = gmudTextJson as {
	caihua_ask1: string;
	caihua_ask2: string;
	no_int_text: string;
	not_read_text: string;
};
const exportedGmudSystem = gmudSystemJson as {
	buzzer_se: { name: string };
	cancel_se: { name: string };
};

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
	setGameParty(new Game_Party(actors));
	setGamePlayer(new Game_Player());
	const map = new Game_Map();
	setGameMap(map);
}

describe("Scene_Item", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("displays inventory items and heals HP when a recover item is used", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.gainHp(-actor.hp + 10);
		$game_party.addActor(1);

		const itemData = itemsJson[1] as NonNullable<(typeof itemsJson)[1]>;
		expect(itemData.recover_hp_rate).toBeGreaterThan(0);

		$game_party.gainItem(1, 3);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		scene.start();

		expect(scene.itemWindow.entries.length).toBeGreaterThan(0);
		expect(scene.itemWindow.entries[0]?.name).toBe(itemData.name);
		expect(scene.helpWindow.text2).toContain(itemData.description);

		const beforeHp = actor.hp;
		const beforeCount = $game_party.itemNumber(1);

		$input.injectKeyDown("Enter");
		scene.update();

		expect(actor.hp).toBeGreaterThan(beforeHp);
		expect($game_party.itemNumber(1)).toBe(beforeCount - 1);
	});

	it("returns to Scene_Menu when B is pressed", () => {
		const input = new Input();
		const registry = new SceneRegistry(new Graphics(), input);
		const scene = new Scene_Item(input, registry, $game_party, $game_actors);
		scene.start();

		input.injectKeyDown("Escape");
		scene.update();
		registry.tick();

		expect(registry.$scene?.sceneName).toBe("Scene_Menu");
	});

	it("opens Scene_Study when a readable kungfu book is used", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		$game_party.addActor(1);
		$game_party.gainItem(11, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.selectedItem?.name).toBe("拳经");

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBeInstanceOf(Scene_Study);
		const study = registry.$scene as Scene_Study;
		expect(study.selectedStudyEntry).toEqual({ kungfuId: 2, maxLevel: 250 });
		expect(actor.classId).toBe(9);
		expect($game_party.itemNumber(11)).toBe(1);
	});

	it("does not open book study before reading literacy is learned", () => {
		$game_party.addActor(1);
		$game_party.gainItem(11, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.talkWindow.visible).toBe(true);
		expect(scene.talkWindow.text).toBe(exportedGmudText.no_int_text);
		expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
		expect(scene.itemWindow.active).toBe(false);
		expect($game_party.itemNumber(11)).toBe(1);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Escape");
		registry.tick();

		expect(scene.talkWindow.visible).toBe(false);
		expect(scene.itemWindow.active).toBe(true);
	});

	it("does not open book study for a non-Xiaoyao school actor", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.classId = 1;
		$game_party.addActor(1);
		$game_party.gainItem(11, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.talkWindow.visible).toBe(true);
		expect(scene.talkWindow.text).toBe(exportedGmudText.not_read_text);
		expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
		expect(actor.classId).toBe(1);
		expect($game_party.itemNumber(11)).toBe(1);
	});

	it("asks twice before changing gender for Caihua Baodian", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.gender = 0;
		$game_party.addActor(1);
		$game_party.gainItem(20, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.selectedItem?.name).toBe("菜花宝典");

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.talkWindow.visible).toBe(true);
		expect(scene.talkWindow.text).toBe(exportedGmudText.caihua_ask1);
		expect(scene.confirmWindow.visible).toBe(true);
		expect(scene.confirmWindow.active).toBe(true);
		expect(scene.itemWindow.active).toBe(false);
		expect(actor.gender).toBe(0);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();

		expect(scene.talkWindow.text).toBe(exportedGmudText.caihua_ask2);
		expect(actor.gender).toBe(0);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.confirmWindow.active).toBe(false);
		expect(scene.talkWindow.visible).toBe(false);
		expect(actor.gender).toBe(2);
		expect(actor.classId).toBe(0);
		expect($game_party.itemNumber(20)).toBe(1);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBeInstanceOf(Scene_Study);
		const study = registry.$scene as Scene_Study;
		expect(study.selectedStudyEntry).toEqual({ kungfuId: 22, maxLevel: 250 });
		expect(actor.classId).toBe(9);
	});

	it("cancels Caihua Baodian confirmation without changing gender", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.gender = 0;
		$game_party.addActor(1);
		$game_party.gainItem(20, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();
		scene.confirmWindow.index = 1;

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.talkWindow.visible).toBe(false);
		expect(actor.gender).toBe(0);
		expect(actor.classId).toBe(0);
	});

	it("plays cancel sound when Caihua Baodian confirmation is dismissed with B", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.gender = 0;
		$game_party.addActor(1);
		$game_party.gainItem(20, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Escape");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.talkWindow.visible).toBe(false);
		expect(scene.itemWindow.active).toBe(true);
		expect(actor.gender).toBe(0);
		expect($game_system.lastSe?.name).toBe(exportedGmudSystem.cancel_se.name);
	});

	it("does not confirm or study Caihua Baodian for a female actor", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.gender = 1;
		$game_party.addActor(1);
		$game_party.gainItem(20, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(actor.gender).toBe(1);
		expect(actor.classId).toBe(0);
		expect($game_party.itemNumber(20)).toBe(1);
		expect($game_system.lastSe?.name).toBe(exportedGmudSystem.buzzer_se.name);
	});

	it("equips the selected weapon when C is pressed", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainWeapon(1, 1);

		const weaponData = weaponsJson[1] as NonNullable<(typeof weaponsJson)[1]>;
		const gmudWeaponData = gmudWeaponsJson[1] as NonNullable<
			(typeof gmudWeaponsJson)[1]
		>;
		const beforeAtk = actor.atk;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.entries.length).toBe(1);
		expect(scene.itemWindow.entries[0]?.name).toBe(weaponData.name);

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(actor.equips[0]?.id).toBe(1);
		expect(actor.equips[0]?.atk).toBe(weaponData.atk);
		expect(actor.equips[0]?.type).toBe(gmudWeaponData.type);
		expect(actor.atk).toBe(beforeAtk + weaponData.atk);
		expect($game_party.weaponNumber(1)).toBe(1);
	});

	it("unequips the selected weapon when C is pressed again", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainWeapon(1, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();
		expect(actor.equips[0]?.id).toBe(1);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();

		expect(actor.equips[0]).toBeNull();
		expect($game_party.weaponNumber(1)).toBe(1);
	});

	it("equips and unequips the selected armor when C is pressed", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainArmor(1, 1);

		const armorData = armorsJson[1] as NonNullable<(typeof armorsJson)[1]>;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.entries.length).toBe(1);
		expect(scene.itemWindow.entries[0]?.name).toBe(armorData.name);

		$input.injectKeyDown("Enter");
		registry.tick();
		expect(actor.equips[1]?.id).toBe(1);
		expect($game_party.armorNumber(1)).toBe(1);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Enter");
		registry.tick();
		expect(actor.equips[1]).toBeNull();
		expect($game_party.armorNumber(1)).toBe(1);
	});

	it("ignores confirm input when the inventory is empty", () => {
		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.entries.length).toBe(0);

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.itemWindow.entries.length).toBe(0);
	});

	it("does not consume non-recovery items from the item scene", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		$game_party.addActor(1);
		$game_party.gainItem(10, 1);
		const beforeHp = actor.hp;

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		expect(scene.itemWindow.selectedItem?.name).toBe("海外仙丹");

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(actor.hp).toBe(beforeHp);
		expect($game_party.itemNumber(10)).toBe(1);
	});

	it("cancels Caihua Baodian confirmation with B", () => {
		const actor = $game_actors.get(1);
		if (!actor) throw new Error("actor 1 not found");
		actor.learnKungfu(11, 1);
		actor.gender = 0;
		$game_party.addActor(1);
		$game_party.gainItem(20, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();
		expect(scene.confirmWindow.visible).toBe(true);

		$input.injectKeyUp("Enter");
		$input.update();
		$input.injectKeyDown("Escape");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect(scene.talkWindow.visible).toBe(false);
		expect(scene.itemWindow.active).toBe(true);
		expect(actor.gender).toBe(0);
	});

	it("ignores readable books when no actor is in the party", () => {
		$game_party.gainItem(11, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect(scene.confirmWindow.visible).toBe(false);
		expect($game_party.itemNumber(11)).toBe(1);
	});

	it("ignores equipment entries when no actor is in the party", () => {
		$game_party.gainWeapon(1, 1);

		const registry = new SceneRegistry(new Graphics(), $input);
		const scene = new Scene_Item($input, registry, $game_party, $game_actors);
		registry.$scene = scene;
		registry.tick();

		$input.injectKeyDown("Enter");
		registry.tick();

		expect(registry.$scene).toBe(scene);
		expect($game_party.weaponNumber(1)).toBe(1);
		expect(scene.itemWindow.selectedItem?.equipped).toBe(false);
	});
});
