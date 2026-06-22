import { beforeEach, describe, expect, it } from "vitest";
import { Game_Actors } from "../../../src/data/Game_Actors";
import { Game_Party } from "../../../src/data/Game_Party";
import { Input } from "../../../src/rgss/Input";
import { Window_ShopBuy } from "../../../src/rgss/window/Window_ShopBuy";
import { Window_ShopDialog } from "../../../src/rgss/window/Window_ShopDialog";
import { Window_ShopNumber } from "../../../src/rgss/window/Window_ShopNumber";
import { Window_ShopSell } from "../../../src/rgss/window/Window_ShopSell";
import actorsJson from "../../../public/data/Actors.json";
import { setGameActors, setGameParty, setInput } from "../../../src/shell/globals";

function resetGlobals(): Game_Party {
	const input = new Input();
	const actors = new Game_Actors(actorsJson as (typeof actorsJson)[number][]);
	const party = new Game_Party(actors);
	setInput(input);
	setGameActors(actors);
	setGameParty(party);
	return party;
}

describe("shop windows", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("renders buy dialog text and buy goods with prices", () => {
		const dialog = new Window_ShopDialog("buy");
		const buy = new Window_ShopBuy(0, 64, 320, 160, [
			[1, 1],
			[2, 1],
			[3, 4],
		]);

		expect(dialog.contents.textOps.map((op) => op.text).join("\n")).toContain(
			"买",
		);
		expect(buy.entries.map((entry) => entry.name)).toEqual([
			"烤鸡腿",
			"菜刀",
			"布衣",
		]);
		expect(buy.selectedGood?.type).toBe("item");
		expect(buy.selectedGood?.price).toBe(30);
	});

	it("renders sellable inventory with 70 percent sale prices", () => {
		const party = resetGlobals();
		party.gainItem(1, 3);
		party.gainWeapon(1, 1);

		const sell = new Window_ShopSell(0, 64, 320, 160, party);

		expect(sell.entries.length).toBe(2);
		expect(sell.entries[0]).toMatchObject({
			type: "item",
			id: 1,
			count: 3,
			price: 21,
		});
		expect(sell.entries[1]).toMatchObject({
			type: "weapon",
			id: 1,
			count: 1,
			price: 70,
		});
	});

	it("updates sell entries when inventory changes", () => {
		const party = resetGlobals();
		party.gainItem(1, 1);
		const sell = new Window_ShopSell(0, 64, 320, 160, party);

		expect(sell.entries.length).toBe(1);

		party.loseItem(1, 1);
		sell.refresh();

		expect(sell.entries.length).toBe(0);
		expect(sell.selectedEntry).toBeNull();
	});

	it("clamps shop number input between one and max", () => {
		const input = new Input();
		setInput(input);
		const number = new Window_ShopNumber(0, 128, 240, 96);
		number.set(3, 20);
		number.active = true;

		input.injectKeyDown("ArrowUp");
		input.update();
		number.update();
		expect(number.number).toBe(2);

		input.injectKeyUp("ArrowUp");
		input.update();
		input.injectKeyDown("ArrowUp");
		input.update();
		number.update();
		input.injectKeyUp("ArrowUp");
		input.update();
		input.injectKeyDown("ArrowUp");
		input.update();
		number.update();
		expect(number.number).toBe(3);

		input.injectKeyUp("ArrowUp");
		input.update();
		input.injectKeyDown("ArrowDown");
		input.update();
		number.update();
		expect(number.number).toBe(2);
	});
});
