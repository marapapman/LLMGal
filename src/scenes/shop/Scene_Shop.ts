import type { Game_Party, InventorySlot } from "../../data/Game_Party";
import type { Input } from "../../rgss/Input";
import { WindowHelp } from "../../rgss/window/WindowHelp";
import { Window_ShopBuy } from "../../rgss/window/Window_ShopBuy";
import { Window_ShopDialog, type ShopMode } from "../../rgss/window/Window_ShopDialog";
import { Window_ShopNumber } from "../../rgss/window/Window_ShopNumber";
import { Window_ShopSell } from "../../rgss/window/Window_ShopSell";
import type { ShopEntry, ShopGoodTuple } from "../../rgss/window/shop-data";
import { $game_map, $game_player } from "../../shell/globals";
import { Scene_Map } from "../Scene_Map";
import { Scene } from "../Scene";
import type { SceneRegistry } from "../scene-registry";

const MAX_ITEM_COUNT = 99;

export class Scene_Shop extends Scene {
	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _party: Game_Party;
	private readonly _goods: ShopGoodTuple[];
	private readonly _mode: ShopMode;
	private _dialogWindow?: Window_ShopDialog;
	private _helpWindow?: WindowHelp;
	private _buyWindow?: Window_ShopBuy;
	private _sellWindow?: Window_ShopSell;
	private _numberWindow?: Window_ShopNumber;
	private _pendingEntry?: ShopEntry;
	private _pendingAction?: ShopMode;

	constructor(
		input: Input,
		registry: SceneRegistry,
		party: Game_Party,
		goods: ShopGoodTuple[],
		phaserScene?: unknown,
	) {
		super(phaserScene);
		this._input = input;
		this._registry = registry;
		this._party = party;
		this._goods = goods;
		this._mode = goods.length > 0 ? "buy" : "sell";
	}

	get helpWindow(): WindowHelp {
		if (this._helpWindow == null) {
			throw new Error("help window has not been created");
		}
		return this._helpWindow;
	}

	get buyWindow(): Window_ShopBuy | undefined {
		return this._buyWindow;
	}

	get sellWindow(): Window_ShopSell | undefined {
		return this._sellWindow;
	}

	override get sceneName(): string {
		return "Scene_Shop";
	}

	start(): void {
		this._dialogWindow = new Window_ShopDialog(this._mode);
		this._helpWindow = new WindowHelp(0, 320, 640, 160);
		this._numberWindow = new Window_ShopNumber(200, 192, 240, 96);
		if (this._mode === "buy") {
			this._buyWindow = new Window_ShopBuy(
				8,
				64,
				360,
				256,
				this._goods,
				(entry) => this._updateHelp(entry),
			);
		} else {
			this._sellWindow = new Window_ShopSell(
				8,
				64,
				360,
				256,
				this._party,
				this._party.actors[0],
				(entry) => this._updateHelp(entry),
			);
		}
		if (this.phaserScene) {
			this._dialogWindow.bindScene(this.phaserScene);
			this._helpWindow.bindScene(this.phaserScene);
			this._numberWindow.bindScene(this.phaserScene);
			this._buyWindow?.bindScene(this.phaserScene);
			this._sellWindow?.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._input.update();
		this._dialogWindow?.update();
		this._helpWindow?.update();
		this._numberWindow?.update();
		this._buyWindow?.update();
		this._sellWindow?.update();

		if (this._numberWindow?.active) {
			this._updateNumber();
			return;
		}
		if (this._input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!this._input.trigger("C")) {
			return;
		}
		if (this._mode === "buy") {
			this._buySelected();
		} else {
			this._sellSelected();
		}
	}

	dispose(): void {
		this._dialogWindow?.dispose();
		this._dialogWindow = undefined;
		this._helpWindow?.dispose();
		this._helpWindow = undefined;
		this._numberWindow?.dispose();
		this._numberWindow = undefined;
		this._buyWindow?.dispose();
		this._buyWindow = undefined;
		this._sellWindow?.dispose();
		this._sellWindow = undefined;
	}

	private _buySelected(): void {
		const entry = this._buyWindow?.selectedGood;
		if (entry == null) {
			this._helpWindow?.set_text("没有可买的商品");
			return;
		}
		if (this._party.gold < entry.price) {
			this._helpWindow?.set_text("金钱不足", entry.name);
			return;
		}
		if (this._ownedCount(entry) >= MAX_ITEM_COUNT) {
			this._helpWindow?.set_text("已经无法再持有", entry.name);
			return;
		}
		if (entry.type === "item") {
			this._openNumber("buy", entry, this._maxBuyCount(entry));
			return;
		}
		this._buyEntry(entry, 1);
	}

	private _sellSelected(): void {
		const entry = this._sellWindow?.selectedEntry;
		if (entry == null) {
			this._helpWindow?.set_text("没有可卖的物品");
			return;
		}
		if (entry.type === "item" && entry.count > 1) {
			this._openNumber("sell", entry, entry.count);
			return;
		}
		this._sellEntry(entry, 1);
	}

	private _updateNumber(): void {
		if (this._input.trigger("B")) {
			this._closeNumber();
			return;
		}
		if (!this._input.trigger("C") || this._pendingEntry == null) {
			return;
		}
		const count = this._numberWindow?.number ?? 1;
		if (this._pendingAction === "buy") {
			this._buyEntry(this._pendingEntry, count);
		} else {
			this._sellEntry(this._pendingEntry, count);
		}
		this._closeNumber();
	}

	private _openNumber(action: ShopMode, entry: ShopEntry, max: number): void {
		if (max <= 0) {
			this._helpWindow?.set_text("已经无法再持有", entry.name);
			return;
		}
		this._pendingAction = action;
		this._pendingEntry = entry;
		this._numberWindow?.set(max, entry.price);
		if (this._numberWindow) {
			this._numberWindow.active = true;
			this._numberWindow.visible = true;
		}
		if (this._buyWindow) {
			this._buyWindow.active = false;
		}
		if (this._sellWindow) {
			this._sellWindow.active = false;
		}
	}

	private _closeNumber(): void {
		this._pendingAction = undefined;
		this._pendingEntry = undefined;
		if (this._numberWindow) {
			this._numberWindow.active = false;
			this._numberWindow.visible = false;
		}
		this._buyWindow?.refresh();
		this._sellWindow?.refresh();
		if (this._buyWindow) {
			this._buyWindow.active = this._mode === "buy";
		}
		if (this._sellWindow) {
			this._sellWindow.active = this._mode === "sell";
		}
	}

	private _maxBuyCount(entry: ShopEntry): number {
		const capacity = MAX_ITEM_COUNT - this._ownedCount(entry);
		if (entry.price <= 0) {
			return capacity;
		}
		return Math.min(capacity, Math.floor(this._party.gold / entry.price));
	}

	private _buyEntry(entry: ShopEntry, amount: number): void {
		const count = Math.max(1, Math.floor(amount));
		this._party.loseGold(entry.price * count);
		this._gainEntry(entry, count);
		this._helpWindow?.set_text(
			`${entry.name} 已买入`,
			`数量:${count}  剩余金钱:${this._party.gold}`,
		);
		this._buyWindow?.refresh();
	}

	private _sellEntry(entry: ShopEntry, amount: number): void {
		const count = Math.max(1, Math.floor(amount));
		this._party.gainGold(entry.price * count);
		this._party.loseInventory(
			{ id: entry.id, type: entry.type, count: entry.count } satisfies InventorySlot,
			count,
		);
		this._sellWindow?.refresh();
		this._helpWindow?.set_text(
			`${entry.name} 已卖出`,
			`数量:${count}  当前金钱:${this._party.gold}`,
		);
		if (this._sellWindow?.entries.length === 0) {
			this._returnToMap();
		}
	}

	private _ownedCount(entry: ShopEntry): number {
		switch (entry.type) {
			case "item":
				return this._party.itemNumber(entry.id);
			case "weapon":
				return this._party.weaponNumber(entry.id);
			case "armor":
				return this._party.armorNumber(entry.id);
		}
	}

	private _gainEntry(entry: ShopEntry, amount: number): void {
		switch (entry.type) {
			case "item":
				this._party.gainItem(entry.id, amount);
				break;
			case "weapon":
				this._party.gainWeapon(entry.id, amount);
				break;
			case "armor":
				this._party.gainArmor(entry.id, amount);
				break;
		}
	}

	private _updateHelp(entry: ShopEntry | null): void {
		if (entry == null) {
			this._helpWindow?.set_text(
				this._mode === "buy" ? "没有可买的商品" : "没有可卖的物品",
			);
			return;
		}
		this._helpWindow?.set_text(
			entry.name,
			`价格:${entry.price}  持有:${this._ownedCount(entry)}`,
		);
	}

	private _returnToMap(): void {
		this._registry.$scene = new Scene_Map(
			this._registry.graphics,
			$game_map.mapId,
			$game_player.x,
			$game_player.y,
			this.phaserScene,
			this._registry,
		);
	}
}
