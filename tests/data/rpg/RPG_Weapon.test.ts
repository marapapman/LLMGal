import { describe, expect, it } from "vitest";
import { RPG_Weapon } from "../../../src/data/rpg/RPG_Weapon";
import weaponsJson from "../../../public/data/Weapons.json";
import gmudWeaponsJson from "../../../public/data/GmudWeapon.json";

describe("RPG_Weapon", () => {
	it("loads weapon 1 from real Weapons.json", () => {
		const data = weaponsJson[1] as NonNullable<(typeof weaponsJson)[1]>;
		const weapon = new RPG_Weapon(data);

		expect(weapon.id).toBe(data.id);
		expect(weapon.name).toBe(data.name);
		expect(weapon.atk).toBe(data.atk);
		expect(weapon.pdef).toBe(data.pdef);
		expect(weapon.mdef).toBe(data.mdef);
		expect(weapon.price).toBe(data.price);
	});

	it("handles null slot safely", () => {
		const weapon = new RPG_Weapon({});

		expect(weapon.id).toBe(0);
		expect(weapon.name).toBe("");
		expect(weapon.atk).toBe(0);
	});

	it("loads str_plus from data", () => {
		const weapon = new RPG_Weapon({ str_plus: 5 });
		expect(weapon.str_plus).toBe(5);
	});

	it("loads agi_plus from data", () => {
		const weapon = new RPG_Weapon({ agi_plus: 3 });
		expect(weapon.agi_plus).toBe(3);
	});

	it("loads int_plus from data", () => {
		const weapon = new RPG_Weapon({ int_plus: 2 });
		expect(weapon.int_plus).toBe(2);
	});

	it("loads dex_plus from data", () => {
		const weapon = new RPG_Weapon({ dex_plus: 1 });
		expect(weapon.dex_plus).toBe(1);
	});

	it("loads Ruby weapon type from GmudWeapon data", () => {
		const data = gmudWeaponsJson[1] as NonNullable<(typeof gmudWeaponsJson)[1]>;
		const weapon = new RPG_Weapon(data);

		expect(weapon.type).toBe(1);
	});
});
