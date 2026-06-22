import { Scene } from "../Scene";
import type { Input } from "../../rgss/Input";
import type { Game_Party } from "../../data/Game_Party";
import type { Game_Actors } from "../../data/Game_Actors";
import type { EquipItem } from "../../data/Game_Actor";
import type { SceneRegistry } from "../scene-registry";
import { Scene_Menu } from "./Scene_Menu";
import { Scene_Study } from "../Scene_Study";
import { Window_Item } from "../../rgss/window/Window_Item";
import { WindowHelp } from "../../rgss/window/WindowHelp";
import itemsJson from "../../../public/data/Items.json";
import gmudItemsJson from "../../../public/data/GmudItem.json";

interface ItemData {
	id: number;
	name: string;
	description: string;
	recover_hp_rate: number;
	recover_hp: number;
	recover_sp_rate: number;
	recover_sp: number;
}

interface BookItemData {
	id: number;
	is_book?: boolean;
	skill_list?: unknown[];
}

const XIAOYAO_CLASS_ID = 9;

export class Scene_Item extends Scene {
	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _party: Game_Party;
	private readonly _actors: Game_Actors;
	private _itemWindow?: Window_Item;
	private _helpWindow?: WindowHelp;

	constructor(
		input: Input,
		registry: SceneRegistry,
		party: Game_Party,
		actors: Game_Actors,
		phaserScene?: unknown,
	) {
		super(phaserScene);
		this._input = input;
		this._registry = registry;
		this._party = party;
		this._actors = actors;
	}

	get itemWindow(): Window_Item {
		if (!this._itemWindow) {
			throw new Error("item window has not been created");
		}
		return this._itemWindow;
	}

	get helpWindow(): WindowHelp {
		if (!this._helpWindow) {
			throw new Error("help window has not been created");
		}
		return this._helpWindow;
	}

	start(): void {
		this._helpWindow = new WindowHelp(0, 0, 640, 64);
		this._itemWindow = new Window_Item(
			0,
			64,
			640,
			416,
			this._party,
			(entry) => {
				this._helpWindow?.set_text(entry?.name ?? "", entry?.description ?? "");
			},
		);
		this._itemWindow.setActor(this._party.actors[0]);
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._itemWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._input.update();
		this._helpWindow?.update();
		this._itemWindow?.update();

		if (this._input.trigger("B")) {
			this._registry.$scene = new Scene_Menu(
				this._input,
				this._registry,
				this._party,
				this._actors,
				this.phaserScene,
			);
			return;
		}

		if (this._input.trigger("C")) {
			this._useItem();
		}
	}

	dispose(): void {
		this._helpWindow?.dispose();
		this._helpWindow = undefined;
		this._itemWindow?.dispose();
		this._itemWindow = undefined;
	}

	private _useItem(): void {
		const entry = this._itemWindow?.selectedItem;
		if (!entry || entry.count <= 0) {
			return;
		}
		if (entry.type === "weapon" || entry.type === "armor") {
			this._toggleEquip(entry.id, entry.name, entry.type);
			return;
		}
		const book = this._bookData(entry.id);
		if (book?.is_book && this._bookSkillList(book).length > 0) {
			this._readBook(book);
			return;
		}
		const data = itemsJson[entry.id] as ItemData | undefined;
		if (!data) {
			return;
		}
		if (
			data.recover_hp_rate <= 0 &&
			data.recover_hp <= 0 &&
			data.recover_sp_rate <= 0 &&
			data.recover_sp <= 0
		) {
			return;
		}
		const actor = this._party.actors[0];
		if (!actor) {
			return;
		}
		if (data.recover_hp_rate > 0) {
			actor.gainHp(Math.floor((actor.maxhp * data.recover_hp_rate) / 100));
		}
		if (data.recover_hp > 0) {
			actor.gainHp(data.recover_hp);
		}
		if (data.recover_sp_rate > 0) {
			actor.gainSp(Math.floor((actor.maxsp * data.recover_sp_rate) / 100));
		}
		if (data.recover_sp > 0) {
			actor.gainSp(data.recover_sp);
		}
		this._party.loseInventory(entry, 1);
		this._itemWindow?.refresh();
	}

	private _bookData(itemId: number): BookItemData | undefined {
		return gmudItemsJson[itemId] as BookItemData | undefined;
	}

	private _bookSkillList(book: BookItemData): readonly (readonly [number, number])[] {
		if (!Array.isArray(book.skill_list)) {
			return [];
		}
		return book.skill_list
			.map((entry) => {
				if (!Array.isArray(entry)) {
					return null;
				}
				const kungfuId = Number(entry[0]);
				const maxLevel = Number(entry[1]);
				if (!Number.isFinite(kungfuId) || !Number.isFinite(maxLevel)) {
					return null;
				}
				return [
					Math.max(0, Math.floor(kungfuId)),
					Math.max(0, Math.floor(maxLevel)),
				] as const;
			})
			.filter((entry): entry is readonly [number, number] => entry != null);
	}

	private _readBook(book: BookItemData): void {
		const actor = this._party.actors[0];
		if (!actor) {
			return;
		}
		if (actor.getKungfuLevel(11) === 0) {
			this._helpWindow?.set_text("你还是文盲！", "先学会读书识字后才能研读秘籍");
			return;
		}
		if (actor.classId !== 0 && actor.classId !== XIAOYAO_CLASS_ID) {
			this._helpWindow?.set_text("还是先练好本门武功吧。");
			return;
		}
		actor.classId = XIAOYAO_CLASS_ID;
		this._registry.$scene = new Scene_Study(
			this._input,
			this._registry,
			actor,
			this._party,
			this._bookSkillList(book),
			this.phaserScene,
		);
	}

	private _toggleEquip(
		id: number,
		name: string,
		type: "weapon" | "armor",
	): void {
		const actor = this._party.actors[0];
		if (!actor) {
			return;
		}
		if (actor.isEquipped(id)) {
			actor.equipByType(type, null);
		} else {
			const equipItem: EquipItem = { id, name };
			actor.equipByType(type, equipItem);
		}
		this._itemWindow?.refresh();
	}
}
