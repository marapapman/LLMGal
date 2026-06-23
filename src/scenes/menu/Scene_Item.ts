import { Scene } from "../Scene";
import type { Input } from "../../rgss/Input";
import type { Game_Party } from "../../data/Game_Party";
import type { Game_Actors } from "../../data/Game_Actors";
import type { EquipItem } from "../../data/Game_Actor";
import type { AudioFile } from "../../data/Game_System";
import type { SceneRegistry } from "../scene-registry";
import { Scene_Menu } from "./Scene_Menu";
import { Scene_Study } from "../Scene_Study";
import { Window_Item } from "../../rgss/window/Window_Item";
import { WindowCommand } from "../../rgss/window/WindowCommand";
import { WindowHelp } from "../../rgss/window/WindowHelp";
import { weaponEquipData } from "@data/weapon-data";
import { $game_system } from "../../shell/globals";
import itemsJson from "../../../public/data/Items.json";
import gmudItemsJson from "../../../public/data/GmudItem.json";
import gmudSystemJson from "../../../public/data/GmudSystem.json";
import gmudTextJson from "../../../public/data/GmudText.json";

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

interface GmudTextData {
	caihua_ask1?: string;
	caihua_ask2?: string;
	no_int_text?: string;
	not_read_text?: string;
}

interface GmudSystemData {
	buzzer_se?: AudioFile;
	cancel_se?: AudioFile;
}

const XIAOYAO_CLASS_ID = 9;
const CAIHUA_BOOK_ID = 20;
const GENDER_MALE = 0;
const GENDER_FEMALE = 1;
const GENDER_EUNUCH = 2;
const GMUD_TEXT = gmudTextJson as GmudTextData;
const GMUD_SYSTEM = gmudSystemJson as GmudSystemData;

export class Scene_Item extends Scene {
	static readonly sceneName = "Scene_Item";

	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _party: Game_Party;
	private readonly _actors: Game_Actors;
	private _itemWindow?: Window_Item;
	private _helpWindow?: WindowHelp;
	private _talkWindow?: WindowHelp;
	private _confirmWindow?: WindowCommand;
	private _caihuaAskStep = 0;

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

	get talkWindow(): WindowHelp {
		if (!this._talkWindow) {
			throw new Error("talk window has not been created");
		}
		return this._talkWindow;
	}

	get confirmWindow(): WindowCommand {
		if (!this._confirmWindow) {
			throw new Error("confirm window has not been created");
		}
		return this._confirmWindow;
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
		this._talkWindow = new WindowHelp(80, 304, 480, 160);
		this._talkWindow.visible = false;
		this._talkWindow.z = this._helpWindow.z + 100;
		this._confirmWindow = new WindowCommand(200, 416, 240, 64, [
			"确定",
			"放弃",
		]);
		this._confirmWindow.column_max = 2;
		this._confirmWindow.visible = false;
		this._confirmWindow.active = false;
		this._confirmWindow.z = 800;
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._itemWindow.bindScene(this.phaserScene);
			this._talkWindow.bindScene(this.phaserScene);
			this._confirmWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._input.update();
		this._helpWindow?.update();
		this._talkWindow?.update();
		if (this._confirmWindow?.visible) {
			this._confirmWindow.update();
			this._handleCaihuaConfirm();
			return;
		}
		if (this._talkWindow?.visible) {
			if (this._input.trigger("B") || this._input.trigger("C")) {
				this._closeTalkWindow();
			}
			return;
		}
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
		this._talkWindow?.dispose();
		this._talkWindow = undefined;
		this._confirmWindow?.dispose();
		this._confirmWindow = undefined;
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
		if (book.id === CAIHUA_BOOK_ID) {
			if (actor.gender === GENDER_FEMALE) {
				this._playSe(GMUD_SYSTEM.buzzer_se);
				return;
			}
			if (actor.gender === GENDER_MALE) {
				this._startCaihuaConfirm();
				return;
			}
		}
		if (actor.getKungfuLevel(11) === 0) {
			this._playSe(GMUD_SYSTEM.buzzer_se);
			this._showTalkWindow(this._text(GMUD_TEXT.no_int_text, "你还是文盲！"));
			return;
		}
		if (actor.classId !== 0 && actor.classId !== XIAOYAO_CLASS_ID) {
			this._playSe(GMUD_SYSTEM.buzzer_se);
			this._showTalkWindow(this._text(GMUD_TEXT.not_read_text, "还是先练好本门武功吧。"));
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

	private _startCaihuaConfirm(): void {
		if (!this._confirmWindow) {
			return;
		}
		if (this._itemWindow) {
			this._itemWindow.active = false;
		}
		this._caihuaAskStep = 1;
		this._showTalkWindow(this._text(GMUD_TEXT.caihua_ask1, "真的要修炼吗？"));
		this._confirmWindow.index = 0;
		this._confirmWindow.visible = true;
		this._confirmWindow.active = true;
		this._confirmWindow.refresh();
	}

	private _handleCaihuaConfirm(): void {
		if (this._input.trigger("B")) {
			this._playSe(GMUD_SYSTEM.cancel_se);
			this._closeCaihuaConfirm();
			return;
		}
		if (!this._input.trigger("C")) {
			return;
		}
		if (this._confirmWindow?.index !== 0) {
			this._closeCaihuaConfirm();
			return;
		}
		if (this._caihuaAskStep === 1) {
			this._caihuaAskStep = 2;
			this._showTalkWindow(this._text(GMUD_TEXT.caihua_ask2, "不后悔吗？"));
			return;
		}
		const actor = this._party.actors[0];
		if (actor) {
			actor.gender = GENDER_EUNUCH;
		}
		this._closeCaihuaConfirm();
	}

	private _closeCaihuaConfirm(): void {
		this._caihuaAskStep = 0;
		if (this._confirmWindow) {
			this._confirmWindow.visible = false;
			this._confirmWindow.active = false;
		}
		if (this._talkWindow) {
			this._talkWindow.visible = false;
		}
		if (this._itemWindow) {
			this._itemWindow.active = true;
		}
	}

	private _text(value: string | undefined, fallback: string): string {
		return value != null && value.length > 0 ? value : fallback;
	}

	private _playSe(se: AudioFile | undefined): void {
		if (se != null) {
			$game_system.sePlay(se);
		}
	}

	private _showTalkWindow(text1: string, text2?: string): void {
		if (this._itemWindow) {
			this._itemWindow.active = false;
		}
		this._talkWindow?.set_text(text1, text2);
		if (this._talkWindow) {
			this._talkWindow.visible = true;
		}
	}

	private _closeTalkWindow(): void {
		if (this._talkWindow) {
			this._talkWindow.visible = false;
		}
		if (this._itemWindow) {
			this._itemWindow.active = true;
		}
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
			const equipItem: EquipItem =
				type === "weapon" ? (weaponEquipData(id) ?? { id, name }) : { id, name };
			actor.equipByType(type, equipItem);
		}
		this._itemWindow?.refresh();
	}
}
