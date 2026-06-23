import type { Game_Party, InventorySlot } from "../../data/Game_Party";
import type { Game_Actor } from "../../data/Game_Actor";
import { WindowSelectable } from "./WindowSelectable";
import {
	shopEntryFromInventory,
	type ShopEntry,
} from "./shop-data";

export class Window_ShopSell extends WindowSelectable {
	private readonly _party: Game_Party;
	private readonly _actor?: Game_Actor;
	private readonly _entries: ShopEntry[];
	private readonly _onSelect?: (entry: ShopEntry | null) => void;

	constructor(
		x: number,
		y: number,
		width: number,
		height: number,
		party: Game_Party,
		actor?: Game_Actor,
		onSelect?: (entry: ShopEntry | null) => void,
	) {
		super(x, y, width, height, 0, 32);
		this._party = party;
		this._actor = actor;
		this._entries = this._buildEntries();
		this._onSelect = onSelect;
		this.item_max = this._entries.length;
		if (this.item_max > 0) {
			this.index = 0;
		}
		this.refresh();
		this._notifySelect();
	}

	get entries(): readonly ShopEntry[] {
		return this._entries;
	}

	get selectedEntry(): ShopEntry | null {
		return this._entries[this.index] ?? null;
	}

	update(): void {
		const previous = this.index;
		super.update();
		if (this.index !== previous) {
			this._notifySelect();
		}
	}

	refresh(): void {
		this._entries.length = 0;
		this._entries.push(...this._buildEntries());
		this.item_max = this._entries.length;
		if (this.index >= this.item_max) {
			this.index = Math.max(0, this.item_max - 1);
		}
		super.refresh();
		this._notifySelect();
	}

	protected draw_item(index: number): void {
		const entry = this._entries[index];
		if (entry == null) {
			return;
		}
		const rect = this.item_rect(index);
		this.contents.draw_text(
			rect.x + 4,
			rect.y,
			rect.width - 8,
			rect.height,
			`${entry.name} x${entry.count}  ${entry.price}G`,
			{ align: "left" },
		);
	}

	private _buildEntries(): ShopEntry[] {
		return this._party
			.inventory()
			.map((slot) => this._shopEntryFromSellSlot(slot))
			.filter((entry): entry is ShopEntry => entry != null);
	}

	private _shopEntryFromSellSlot(slot: InventorySlot): ShopEntry | null {
		const entry = shopEntryFromInventory(slot);
		if (entry == null || entry.type === "item" || !this._actor?.isEquipped(entry.id)) {
			return entry;
		}
		const sellableCount = entry.count - 1;
		return sellableCount > 0 ? { ...entry, count: sellableCount } : null;
	}

	private _notifySelect(): void {
		this._onSelect?.(this.selectedEntry);
	}

	private item_rect(index: number): {
		x: number;
		y: number;
		width: number;
		height: number;
	} {
		const row = Math.floor(index / this.column_max);
		const col = index % this.column_max;
		const itemWidth = (this.width - 32) / this.column_max;
		return {
			x: col * itemWidth,
			y: row * this.item_height,
			width: itemWidth,
			height: this.item_height,
		};
	}
}
