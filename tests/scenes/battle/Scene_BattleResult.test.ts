import { describe, expect, it } from "vitest";
import { Game_Actors } from "../../../src/data/Game_Actors";
import { Game_Party } from "../../../src/data/Game_Party";
import { Game_Enemy } from "../../../src/data/battle/Game_Enemy";
import { Game_Troop } from "../../../src/data/battle/Game_Troop";
import { RPG_Enemy } from "../../../src/data/rpg/RPG_Enemy";
import { Graphics } from "../../../src/rgss/Graphics";
import { Scene } from "../../../src/scenes/Scene";
import { Scene_BattleResult } from "../../../src/scenes/battle/Scene_BattleResult";
import actorsJson from "../../../public/data/Actors.json";
import coreJson from "../../../public/data/GmudCore.json";

class TestScene extends Scene {
	start(): void {}
	update(): void {}
	dispose(): void {}
}

describe("Scene_BattleResult", () => {
	it("applies troop rewards to the party on start", () => {
		const actors = new Game_Actors(actorsJson as never, coreJson);
		const party = new Game_Party(actors);
		party.addActor(1);
		const troop = new Game_Troop();
		troop.enemies = [
			new Game_Enemy(new RPG_Enemy({ hp: 1, maxhp: 1, exp: 5000, gold: 123 })),
		];
		const graphics = new Graphics();
		const returnScene = new TestScene();
		const resultScene = new Scene_BattleResult(
			graphics,
			troop,
			party,
			returnScene,
		);

		resultScene.start();

		expect(party.gold).toBe(123);
		expect(party.actors[0]?.exp).toBe(5000);
		expect(resultScene.returnScene).toBe(returnScene);
	});

	it("advances graphics while updating and disposes without side effects", () => {
		const party = new Game_Party();
		const troop = new Game_Troop();
		const graphics = new Graphics();
		const resultScene = new Scene_BattleResult(graphics, troop, party);

		resultScene.update();
		resultScene.dispose();

		expect(graphics.frame_count).toBe(1);
		expect(resultScene.returnScene).toBeNull();
	});
});
