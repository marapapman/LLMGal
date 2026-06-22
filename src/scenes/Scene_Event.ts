import { Scene } from "./Scene";
import type { Input } from "../rgss/Input";
import type { Game_Actor } from "../data/Game_Actor";
import type { Game_Party } from "../data/Game_Party";
import type { SceneRegistry } from "./scene-registry";
import type { ShopGoodTuple } from "../rgss/window/shop-data";
import { Scene_Map } from "./Scene_Map";
import { Scene_Study, type StudySkillSource } from "./Scene_Study";
import { WindowCommand } from "../rgss/window/WindowCommand";
import { WindowHelp } from "../rgss/window/WindowHelp";
import enemiesJson from "../../public/data/Enemies.json";
import {
	$game_actor,
	$game_map,
	$game_party,
	$game_player,
	$game_temp,
	$input,
} from "../shell/globals";

interface EnemyData {
	id?: number;
	name?: string;
	type?: number;
	sell_item?: unknown;
	skill_list?: unknown;
}

export interface SceneEventOptions {
	eventType?: number;
	eventNumber?: number;
	npcId?: number;
	input?: Input;
	registry?: SceneRegistry;
	actor?: Game_Actor;
	party?: Game_Party;
	phaserScene?: unknown;
}

const COUPLE_EVENT_ID = 100000;
const DAXIA_NPC_ID = 7;
const GU_YANWU_NPC_ID = 31;
const DAXIA_EXP_REQUIREMENT = 200000;

export class Scene_Event extends Scene {
	private readonly _eventType: number;
	private readonly _eventNumber: number;
	private readonly _npcId: number;
	private readonly _input?: Input;
	private readonly _registry?: SceneRegistry;
	private readonly _actor?: Game_Actor;
	private readonly _party?: Game_Party;
	private _npcMenu?: WindowCommand;
	private _helpWindow?: WindowHelp;
	private _mode: "npc" | "couple" = "npc";

	constructor(options: SceneEventOptions = {}) {
		super(options.phaserScene);
		this._eventType = options.eventType ?? 0;
		this._eventNumber = options.eventNumber ?? 1;
		this._npcId = options.npcId ?? 0;
		this._input = options.input;
		this._registry = options.registry;
		this._actor = options.actor;
		this._party = options.party;
	}

	get eventType(): number {
		return this._eventType;
	}

	get eventNumber(): number {
		return this._eventNumber;
	}

	get npcId(): number {
		return this._npcId;
	}

	get npcMenu(): WindowCommand {
		if (!this._npcMenu) {
			throw new Error("npc menu has not been created");
		}
		return this._npcMenu;
	}

	get helpWindow(): WindowHelp {
		if (!this._helpWindow) {
			throw new Error("help window has not been created");
		}
		return this._helpWindow;
	}

	start(): void {
		this._helpWindow = new WindowHelp(0, 0, 640, 64);
		const commands = this._menuCommands();
		const height = commands.length * 32 + 32;
		this._npcMenu = new WindowCommand(20, 96, 160, height, commands);
		this._npcMenu.active = true;
		this._npcMenu.visible = true;
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._npcMenu.bindScene(this.phaserScene);
		}
	}

	update(): void {
		const input = this._input ?? $input;
		input?.update();
		this._helpWindow?.update();
		this._npcMenu?.update();
		if (!input || !this._npcMenu) {
			return;
		}
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (input.trigger("C")) {
			this._confirmMenu();
		}
	}

	dispose(): void {
		this._helpWindow?.dispose();
		this._helpWindow = undefined;
		this._npcMenu?.dispose();
		this._npcMenu = undefined;
	}

	private _menuCommands(): string[] {
		if (this._npcId === COUPLE_EVENT_ID) {
			this._mode = "couple";
			return ["请教", "传授", "接受"];
		}
		this._mode = "npc";
		const enemy = this._enemyData();
		const type = Number(enemy?.type ?? 0);
		if (this._isStudyNpc(type)) {
			return ["交谈", "查看", "战斗", "请教"];
		}
		if (type > 0) {
			return ["交谈", "查看", "战斗", "拜师"];
		}
		if (type === -1) {
			return ["交谈", "查看", "战斗", "交易"];
		}
		return ["交谈", "查看", "战斗"];
	}

	private _confirmMenu(): void {
		if (!this._npcMenu) {
			return;
		}
		if (this._mode === "couple") {
			this._confirmCoupleMenu();
			return;
		}
		const command = this._npcMenu.get_command_name(this._npcMenu.index);
		if (command === "请教") {
			this._startNpcStudy();
			return;
		}
		if (command === "交易") {
			this._startShop();
			return;
		}
		if (command === "战斗") {
			this._startBattle();
			return;
		}
		this._helpWindow?.set_text("这个选项还没有接入");
	}

	private _confirmCoupleMenu(): void {
		if (this._npcMenu?.index !== 0) {
			this._helpWindow?.set_text("这个选项还没有接入");
			return;
		}
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			return;
		}
		if (actor.coupleKungfuList.length === 0) {
			this._helpWindow?.set_text("没有可请教的武功");
			return;
		}
		this._switchToStudy(actor.coupleKungfuList);
	}

	private _startNpcStudy(): void {
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			return;
		}
		if (this._npcId === DAXIA_NPC_ID && actor.exp < DAXIA_EXP_REQUIREMENT) {
			this._helpWindow?.set_text("去去去，攒够经验再来吧！");
			return;
		}
		const skillList = this._enemyData()?.skill_list;
		if (!Array.isArray(skillList) || skillList.length === 0) {
			this._helpWindow?.set_text("没有可请教的武功");
			return;
		}
		this._switchToStudy(skillList);
	}

	private _switchToStudy(skillList: unknown): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		const actor = this._actor ?? $game_actor;
		const party = this._party ?? $game_party;
		if (!actor || !party) {
			return;
		}
		const normalized = this._normalizeStudySkillList(skillList);
		registry.$scene = new Scene_Study(
			this._input ?? $input,
			registry,
			actor,
			party,
			normalized,
			this.phaserScene,
		);
	}

	private _startShop(): void {
		const registry = this._registry;
		const party = this._party ?? $game_party;
		if (!registry || !party) {
			return;
		}
		const goods = this._normalizeShopGoods(this._enemyData()?.sell_item);
		void import("./shop/Scene_Shop").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_Shop(
					this._input ?? $input,
					registry,
					party,
					goods,
					this.phaserScene,
				);
			}
		});
	}

	private _startBattle(): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		$game_temp.menuCalling = false;
		$game_temp.menuBeep = false;
		$game_temp.battleTroopId = this._npcId;
		void import("./battle/Scene_Battle").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_Battle(
					registry.graphics,
					this._input ?? $input,
					registry,
					this._npcId,
					this.phaserScene,
				);
			}
		});
	}

	private _normalizeShopGoods(value: unknown): ShopGoodTuple[] {
		if (!Array.isArray(value)) {
			return [];
		}
		return value
			.map((entry) => {
				if (!Array.isArray(entry)) {
					return null;
				}
				const type = Number(entry[0]);
				const id = Number(entry[1]);
				if (!Number.isFinite(type) || !Number.isFinite(id)) {
					return null;
				}
				return [
					Math.max(0, Math.floor(type)),
					Math.max(0, Math.floor(id)),
				] as const;
			})
			.filter((entry): entry is readonly [number, number] => entry != null);
	}

	private _normalizeStudySkillList(value: unknown): StudySkillSource[] {
		if (!Array.isArray(value)) {
			return [];
		}
		return value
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

	private _returnToMap(): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		const mapId = $game_map?.mapId || 1;
		registry.$scene = new Scene_Map(
			registry.graphics,
			mapId,
			$game_player?.x ?? 0,
			$game_player?.y ?? 0,
			this.phaserScene,
			registry,
		);
	}

	private _enemyData(): EnemyData | undefined {
		return (enemiesJson as readonly (EnemyData | null)[])[this._npcId] ?? undefined;
	}

	private _isStudyNpc(type: number): boolean {
		const actor = this._actor ?? $game_actor;
		return (
			(type > 0 && actor?.teacherId === this._npcId) ||
			this._npcId === DAXIA_NPC_ID ||
			this._npcId === GU_YANWU_NPC_ID
		);
	}
}
