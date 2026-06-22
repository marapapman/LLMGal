import { WindowSelectable } from "./WindowSelectable";
import type { Game_Party, InventorySlot } from "../../data/Game_Party";
import type { Game_Actor } from "../../data/Game_Actor";
import itemsJson from "../../../public/data/Items.json";
import weaponsJson from "../../../public/data/Weapons.json";
import armorsJson from "../../../public/data/Armors.json";

export interface ItemEntry {
	id: number;
	name: string;
	description: string;
	count: number;
	type: InventorySlot["type"];
	equipped?: boolean;
}

interface ItemData {
	id: number;
	name: string;
	description: string;
}

export class Window_Item extends WindowSelectable {
	private readonly _party: Game_Party;
	private readonly _entries: ItemEntry[];
	private _actor?: Game_Actor;
	private readonly _onSelect?: (entry: ItemEntry | null) => void;

	constructor(
		x: number,
		y: number,
		width: number,
		height: number,
		party: Game_Party,
		onSelect?: (entry: ItemEntry | null) => void,
	) {
		super(x, y, width, height, 0, 32);
		this._party = party;
		this._onSelect = onSelect;
		this._entries = this._buildEntries();
		this.item_max = this._entries.length;
		if (this.item_max > 0 && this.index < 0) {
			this.index = 0;
		}
		this.refresh();
		this._notifySelect();
	}

	get entries(): readonly ItemEntry[] {
		return this._entries;
	}

	get selectedItem(): ItemEntry | null {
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

	setActor(actor: Game_Actor | undefined): void {
		this._actor = actor;
		this.refresh();
	}

	protected draw_item(index: number): void {
		const entry = this._entries[index];
		if (!entry) {
			return;
		}
		const rect = this._itemRectForText(index);
		const prefix = entry.equipped ? "[E] " : "";
		this.contents.draw_text(
			rect.x,
			rect.y,
			rect.width,
			rect.height,
			`${prefix}${entry.name} x${entry.count}`,
			{ align: "left" },
		);
	}

	private _buildEntries(): ItemEntry[] {
		const slots = this._party.inventory();
		return slots
			.map((slot) => this._slotToEntry(slot))
			.filter((entry): entry is ItemEntry => entry != null);
	}

	private _slotToEntry(slot: InventorySlot): ItemEntry | null {
		const data = this._findData(slot.type, slot.id);
		if (!data) {
			return null;
		}
		return {
			id: slot.id,
			name: data.name ?? "",
			description: data.description ?? "",
			count: slot.count,
			type: slot.type,
			equipped: this._actor?.isEquipped(slot.id) ?? false,
		};
	}

	private _findData(
		type: InventorySlot["type"],
		id: number,
	): ItemData | undefined {
		switch (type) {
			case "item":
				return itemsJson[id] as ItemData | undefined;
			case "weapon":
				return weaponsJson[id] as ItemData | undefined;
			case "armor":
				return armorsJson[id] as ItemData | undefined;
			default:
				return undefined;
		}
	}

	private _notifySelect(): void {
		this._onSelect?.(this.selectedItem);
	}

	private _itemRectForText(index: number): {
		x: number;
		y: number;
		width: number;
		height: number;
	} {
		const rect = this.item_rect(index);
		rect.x += 4;
		rect.width -= 8;
		return rect;
	}

	private item_rect(index: number): {
		x: number;
		y: number;
		width: number;
		height: number;
	} {
		const row = Math.floor(index / this.column_max);
		const col = index % this.column_max;
		const item_width = (this.width - 32) / this.column_max;
		return {
			x: col * item_width,
			y: row * this.item_height,
			width: item_width,
			height: this.item_height,
		};
	}
}
