import type { InventorySlot } from "../../data/Game_Party";
import itemsJson from "../../../public/data/Items.json";
import weaponsJson from "../../../public/data/Weapons.json";
import armorsJson from "../../../public/data/Armors.json";
import gmudItemsJson from "../../../public/data/GmudItem.json";
import gmudWeaponsJson from "../../../public/data/GmudWeapon.json";
import gmudArmorsJson from "../../../public/data/GmudArmor.json";

export type ShopItemType = "item" | "weapon" | "armor";
export type ShopGoodTuple = readonly unknown[];

export interface ShopEntry {
	type: ShopItemType;
	id: number;
	name: string;
	description: string;
	price: number;
	count: number;
}

interface ShopData {
	id?: number;
	name?: string;
	description?: string;
	price?: number;
	can_sell?: boolean;
}

export function shopTypeFromCode(code: number): ShopItemType | null {
	switch (code) {
		case 1:
			return "item";
		case 2:
			return "weapon";
		case 3:
			return "armor";
		default:
			return null;
	}
}

export function shopCodeFromType(type: ShopItemType): 1 | 2 | 3 {
	switch (type) {
		case "item":
			return 1;
		case "weapon":
			return 2;
		case "armor":
			return 3;
	}
}

export function shopEntryFromGood(good: ShopGoodTuple): ShopEntry | null {
	const type = shopTypeFromCode(Number(good[0]));
	const id = Number(good[1]);
	if (type == null || id <= 0) {
		return null;
	}
	return shopEntry(type, id, 1, false);
}

export function shopEntryFromInventory(slot: InventorySlot): ShopEntry | null {
	if (!canSell(slot.type, slot.id)) {
		return null;
	}
	return shopEntry(slot.type, slot.id, slot.count, true);
}

function shopEntry(
	type: ShopItemType,
	id: number,
	count: number,
	salePrice: boolean,
): ShopEntry | null {
	const data = dataFor(type, id);
	if (data == null) {
		return null;
	}
	const basePrice = Number(data.price ?? 0);
	return {
		type,
		id,
		name: data.name ?? "",
		description: data.description ?? "",
		price: salePrice ? Math.floor(basePrice * 0.7) : basePrice,
		count,
	};
}

function dataFor(type: ShopItemType, id: number): ShopData | undefined {
	switch (type) {
		case "item":
			return itemsJson[id] as ShopData | undefined;
		case "weapon":
			return weaponsJson[id] as ShopData | undefined;
		case "armor":
			return armorsJson[id] as ShopData | undefined;
	}
}

function canSell(type: ShopItemType, id: number): boolean {
	const data = gmudDataFor(type, id);
	return data?.can_sell !== false;
}

function gmudDataFor(type: ShopItemType, id: number): ShopData | undefined {
	switch (type) {
		case "item":
			return gmudItemsJson[id] as ShopData | undefined;
		case "weapon":
			return gmudWeaponsJson[id] as ShopData | undefined;
		case "armor":
			return gmudArmorsJson[id] as ShopData | undefined;
	}
}
