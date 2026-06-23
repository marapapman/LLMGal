import type { EquipItem } from "./Game_Actor";
import weaponsJson from "../../public/data/Weapons.json";
import gmudWeaponsJson from "../../public/data/GmudWeapon.json";

interface WeaponData {
	id?: number;
	name?: string;
	atk?: number;
	str_plus?: number;
	agi_plus?: number;
	int_plus?: number;
	dex_plus?: number;
	type?: number;
	add_atk?: number;
}

function numericField(value: unknown): number | undefined {
	const number = Number(value);
	if (!Number.isFinite(number)) {
		return undefined;
	}
	return Math.floor(number);
}

function assignNumericField<K extends keyof EquipItem>(
	item: EquipItem,
	key: K,
	value: unknown,
): void {
	const number = numericField(value);
	if (number !== undefined) {
		item[key] = number as EquipItem[K];
	}
}

export function weaponEquipData(weaponId: number): EquipItem | null {
	const base = weaponsJson[weaponId] as WeaponData | undefined;
	const extended = gmudWeaponsJson[weaponId] as WeaponData | undefined;
	if (base == null && extended == null) {
		return null;
	}
	const item: EquipItem = {
		id: weaponId,
		name: extended?.name ?? base?.name ?? "",
	};
	assignNumericField(item, "atk", extended?.add_atk ?? extended?.atk ?? base?.atk);
	assignNumericField(item, "str_plus", extended?.str_plus ?? base?.str_plus);
	assignNumericField(item, "agi_plus", extended?.agi_plus ?? base?.agi_plus);
	assignNumericField(item, "int_plus", extended?.int_plus ?? base?.int_plus);
	assignNumericField(item, "dex_plus", extended?.dex_plus ?? base?.dex_plus);
	assignNumericField(item, "type", extended?.type ?? base?.type);
	return item;
}
