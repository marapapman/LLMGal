import { Scene } from "./Scene";
import type { Input } from "../rgss/Input";
import type { Game_Actor, KungfuTeachingTuple } from "../data/Game_Actor";
import type { Game_Party } from "../data/Game_Party";
import type { AudioFile } from "../data/Game_System";
import {
	RPG_Task,
	type QuestTuple,
	type RPG_TaskData,
	type TaskTargetType,
} from "../data/rpg/RPG_Task";
import type { SceneRegistry } from "./scene-registry";
import { formatRewardText } from "./reward-text";
import { shopEntryFromInventory, type ShopGoodTuple } from "../rgss/window/shop-data";
import { Scene_Map } from "./Scene_Map";
import { Scene_Study, type StudySkillSource } from "./Scene_Study";
import {
	encodePlayerCrcMessage,
	verifyPlayerCrcMessage,
} from "@systems/couple-network";
import { splitHelpText } from "./help-text";
import { clearAllSaves } from "../shell/save";
import { WindowBase } from "../rgss/window/WindowBase";
import { WindowCommand } from "../rgss/window/WindowCommand";
import { WindowHelp } from "../rgss/window/WindowHelp";
import enemiesJson from "../../public/data/Enemies.json";
import itemsJson from "../../public/data/Items.json";
import weaponsJson from "../../public/data/Weapons.json";
import armorsJson from "../../public/data/Armors.json";
import gmudArmorJson from "../../public/data/GmudArmor.json";
import gmudKungfuJson from "../../public/data/GmudKungfu.json";
import gmudSystemJson from "../../public/data/GmudSystem.json";
import gmudTaskJson from "../../public/data/GmudTask.json";
import gmudTextJson from "../../public/data/GmudText.json";
import gmudWeaponJson from "../../public/data/GmudWeapon.json";
import mapInfosJson from "../../public/data/MapInfos.json";
import {
	$game_actor,
	$game_actors,
	$game_map,
	$game_party,
	$game_player,
	$game_system,
	$game_task,
	$game_temp,
	$input,
} from "../shell/globals";

interface EnemyData {
	id?: number;
	name?: string;
	age?: number;
	exp?: number;
	hp?: number;
	maxhp?: number;
	atk?: number;
	base_atk?: number;
	str?: number;
	base_str?: number;
	fp_plus?: number;
	pdef?: number;
	agi?: number;
	weapon_id?: number;
	type?: number;
	sell_item?: unknown;
	skill_use?: unknown;
	skill_list?: unknown;
	des_text?: unknown;
	item1?: unknown;
	item2?: unknown;
	item3?: unknown;
	item4?: unknown;
}

interface NamedData {
	name?: string;
}

interface TeacherNeedData {
	teacher_need?: Record<string, unknown>;
}

interface GmudTextData {
	have_school?: unknown;
	normal_talk?: unknown;
	sp_talk_text?: Record<string, unknown>;
	quest_talk?: Record<string, unknown>;
	find_item_text?: string;
	start_fish?: string;
	fish_no_hp?: string;
	fish_no_item?: unknown;
	fish_suc?: unknown;
	fish_fail?: string;
	drink_water_text?: string;
	hp_recover?: string;
	work_text?: unknown;
	work_tired_text?: string;
	finish_work_text?: string;
	wanted_text?: string;
	no_wanted_text?: string;
	game_hall_text?: string;
	play_what_text?: string;
	drink_wine_text?: string;
	boss_text?: unknown;
	suicide_text?: string;
	suicide_ask?: string;
	new_home_ask?: string;
	new_home_fail?: unknown;
	new_home_top?: string;
	step_ask?: string;
	step_fail?: string;
	step_success?: string;
	see_new_home?: string;
	welcome_home?: unknown;
	i_know_text?: string;
	give_task_text?: unknown;
	task_undo_text?: unknown;
	finish_task_text?: string;
	no_npc_live?: string;
	no_kill_task?: string;
	has_reward_text?: string;
	woman_ask?: string;
	gu_no_reward?: string;
	reward_text?: string;
	reward_exp_text?: string;
	reward_pot_text?: string;
	reward_money_text?: string;
	you_bad_text?: string;
	bad_undo_text?: string;
	no_bad_task?: string;
	give_bad_text?: string;
	have_sword?: string;
	welcome_sword?: string;
	choose_type?: string;
	sword_is_making?: string;
	sword_status?: string;
	sword_no_exp?: string;
	sword_no_gold?: string;
	sword_unequip?: string;
	rename_sword?: string;
	sword_ask?: string;
	enter_sword?: string;
	net_info?: unknown;
	net_error?: unknown;
	couple_no_match?: string;
	baishi_suc?: string;
	baishi_text?: unknown;
}

interface GmudSystemData {
	battle_bgm?: unknown;
	boss_bgm?: unknown;
	game_choice?: unknown;
	home_position?: unknown;
	menu_type?: unknown;
	sword_menu?: unknown;
	direction_menu?: unknown;
	set_weapon_name?: unknown;
	weapon_title?: string;
	name_error?: string;
	npc_status_text?: unknown;
	levels?: unknown;
	attack_lv?: unknown;
}

interface GmudKungfuData {
	type?: number;
}

interface GmudEquipData {
	add_atk?: number;
	add_str?: number;
	type?: number;
}

class WindowNpcStatus extends WindowBase {
	private _lines: string[] = [];

	set_lines(lines: string[]): void {
		this._lines = [...lines];
		this.refresh();
	}

	override refresh(): void {
		super.refresh();
		this._lines.forEach((line, index) => {
			this.contents.draw_text(0, index * 28, this.width - 32, 28, line);
		});
		this._syncPhaserText();
	}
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
	rng?: () => number;
	coupleNetwork?: CoupleNetworkAdapter;
}

export interface CoupleNetworkAdapter {
	receive(): string | null | undefined;
	send(message: string): void;
}

export const COUPLE_EVENT_ID = 100000;
const CATCHER_NPC_ID = 3;
const DAXIA_NPC_ID = 7;
const GU_YANWU_NPC_ID = 31;
const SWORD_SMITH_NPC_ID = 148;
const SWORD_CHALLENGE_NPC_ID = 149;
const DAXIA_EXP_REQUIREMENT = 200000;
const SWORD_CHALLENGE_EXP_REQUIREMENT = 150000;
const FISH_POLE_ARMOR_ID = 31;
const FISH_BASKET_ITEM_ID = 18;
const FISH_ITEM_ID = 17;
const CUSTOM_SWORD_WEAPON_ID = 31;
const MAX_SWORD_NAME_LENGTH = 8;
const HAVE_SCHOOL_TEXT = [
	"你已自创门派，无需拜师吧？",
	"你已另有名师，还想到我这儿来偷学师艺吗？",
] as const;
const DEFAULT_NPC_MENUS = [
	["交谈", "查看", "战斗"],
	["交谈", "查看", "战斗", "交易"],
	["交谈", "查看", "战斗", "拜师"],
	["交谈", "查看", "战斗", "请教"],
] as const;
const BAISHI_SUCCESS_TEXT = "你跪了下来，向name恭恭敬敬地磕了四个响头，叫道：「师父」！";
const COUPLE_NET_CANCEL_TEXT = "取消连接！";
const COUPLE_NET_IP_TEXT = "请输入对方IP地址";
const COUPLE_NET_WAIT_TEXT = "等待对方操作……";
const DEFAULT_NORMAL_TALK = "name打了个哈哈：今天的天气真是，哈哈。";
const DEFAULT_NPC_STATUS_TEXT = [
	"name看起来约age0多岁",
	"武艺看起来lv",
	"出手似乎attack",
	"带着：item",
	"des1",
	"des2",
	"des3",
	"des4",
	"des5",
] as const;
const TASK_DATA = new RPG_Task(gmudTaskJson as RPG_TaskData);
const GMUD_TEXT = gmudTextJson as GmudTextData;
const GMUD_SYSTEM = gmudSystemJson as GmudSystemData;
const GMUD_ARMORS = gmudArmorJson as readonly (GmudEquipData | null)[];
const GMUD_KUNGFU = gmudKungfuJson as readonly (GmudKungfuData | null)[];
const GMUD_WEAPONS = gmudWeaponJson as readonly (GmudEquipData | null)[];
export class Scene_Event extends Scene {
	private readonly _eventType: number;
	private readonly _eventNumber: number;
	private readonly _npcId: number;
	private readonly _input?: Input;
	private readonly _registry?: SceneRegistry;
	private readonly _actor?: Game_Actor;
	private readonly _party?: Game_Party;
	private readonly _rng: () => number;
	private readonly _coupleNetwork?: CoupleNetworkAdapter;
	private _npcMenu?: WindowCommand;
	private _confirmWindow?: WindowCommand;
	private _gameWindow?: WindowCommand;
	private _swordWindow?: WindowCommand;
	private _stepWindow?: WindowCommand;
	private _nameWindow?: WindowCommand;
	private _helpWindow?: WindowHelp;
	private _statusWindow?: WindowNpcStatus;
	private _statusLines: string[] = [];
	private _mode: "npc" | "couple" = "npc";
	private _marryStep = 1;
	private _talkStep = 0;
	private _fishStep = 0;
	private _gameStep = 0;
	private _makeSwordStep = 0;
	private _homeStep = 0;
	private _stepNum = 0;
	private _swordNameInput = "";
	private _suicideStep = 0;
	private _textQueue: string[] = [];
	private _textQueueDone: (() => void) | null = null;
	private _returnToMapOnUpdate = false;
	private _mapTransferOnUpdate: { mapId: number; x: number; y: number } | null = null;
	private _coupleInbox: string[] = [];
	private _coupleOutbox: string[] = [];
	private _coupleRequestedKungfuList = false;
	private _coupleRequestedPlayerCrc = false;
	private _couplePlayerCrcVerified = false;

	constructor(options: SceneEventOptions = {}) {
		super(options.phaserScene);
		this._eventType = options.eventType ?? 0;
		this._eventNumber = options.eventNumber ?? 1;
		this._npcId = options.npcId ?? 0;
		this._input = options.input;
		this._registry = options.registry;
		this._actor = options.actor;
		this._party = options.party;
		this._rng = options.rng ?? (() => Math.random());
		this._coupleNetwork = options.coupleNetwork;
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

	get confirmWindow(): WindowCommand {
		if (!this._confirmWindow) {
			throw new Error("confirm window has not been created");
		}
		return this._confirmWindow;
	}

	get gameWindow(): WindowCommand {
		if (!this._gameWindow) {
			throw new Error("game window has not been created");
		}
		return this._gameWindow;
	}

	get swordWindow(): WindowCommand {
		if (!this._swordWindow) {
			throw new Error("sword window has not been created");
		}
		return this._swordWindow;
	}

	get nameWindow(): WindowCommand {
		if (!this._nameWindow) {
			throw new Error("name window has not been created");
		}
		return this._nameWindow;
	}

	get helpWindow(): WindowHelp {
		if (!this._helpWindow) {
			throw new Error("help window has not been created");
		}
		return this._helpWindow;
	}

	get statusWindow(): WindowBase {
		if (!this._statusWindow) {
			throw new Error("status window has not been created");
		}
		return this._statusWindow;
	}

	get statusLines(): readonly string[] {
		return this._statusLines;
	}

	get marryStep(): number {
		return this._marryStep;
	}

	get coupleSentMessages(): readonly string[] {
		return this._coupleOutbox;
	}

	get talkStep(): number {
		return this._talkStep;
	}

	override get sceneName(): string {
		return "Scene_Event";
	}

	receiveCoupleNetworkMessage(message: string): void {
		const normalized = message.trim();
		if (normalized.length > 0) {
			this._coupleInbox.push(normalized);
		}
	}

	start(): void {
		this._helpWindow = new WindowHelp(0, 0, 640, 64);
		this._statusWindow = new WindowNpcStatus(64, 80, 512, 320);
		this._statusWindow.visible = false;
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._statusWindow.bindScene(this.phaserScene);
		}
		if (this._eventType !== 0) {
			this._startNonNpcEvent();
			return;
		}
		const commands = this._menuCommands();
		const height = commands.length * 32 + 32;
		this._npcMenu = new WindowCommand(20, 96, 160, height, commands);
		this._npcMenu.active = true;
		this._npcMenu.visible = true;
		this._confirmWindow = new WindowCommand(200, 416, 240, 64, [
			"确定",
			"放弃",
		]);
		this._confirmWindow.column_max = 2;
		this._confirmWindow.active = false;
		this._confirmWindow.visible = false;
		this._confirmWindow.z = 800;
		if (this.phaserScene) {
			this._npcMenu.bindScene(this.phaserScene);
			this._confirmWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		const input = this._input ?? $input;
		input?.update();
		this._helpWindow?.update();
		this._statusWindow?.update();
		this._npcMenu?.update();
		this._confirmWindow?.update();
		this._gameWindow?.update();
		this._swordWindow?.update();
		this._stepWindow?.update();
		this._nameWindow?.update();
		if (this._mapTransferOnUpdate) {
			const transfer = this._mapTransferOnUpdate;
			this._mapTransferOnUpdate = null;
			this._moveToMap(transfer.mapId, transfer.x, transfer.y);
			return;
		}
		if (this._returnToMapOnUpdate) {
			this._returnToMapOnUpdate = false;
			this._returnToMap();
			return;
		}
		if (!input) {
			return;
		}
		if (this._statusWindow?.visible) {
			if (input.trigger("B") || input.trigger("C")) {
				this._returnToMap();
			}
			return;
		}
		if (this._talkStep > 0) {
			this._updateTalk(input);
			return;
		}
		if (!this._npcMenu) {
			return;
		}
		if (this._mode === "couple" && this._marryStep !== 1) {
			this._updateCoupleConnection(input);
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
		this._statusWindow?.dispose();
		this._statusWindow = undefined;
		this._npcMenu?.dispose();
		this._npcMenu = undefined;
		this._confirmWindow?.dispose();
		this._confirmWindow = undefined;
		this._gameWindow?.dispose();
		this._gameWindow = undefined;
		this._swordWindow?.dispose();
		this._swordWindow = undefined;
		this._stepWindow?.dispose();
		this._stepWindow = undefined;
		this._nameWindow?.dispose();
		this._nameWindow = undefined;
	}

	private _menuCommands(): string[] {
		if (this._npcId === COUPLE_EVENT_ID) {
			this._mode = "couple";
			this._marryStep = 1;
			return ["请教", "传授", "接受"];
		}
		this._mode = "npc";
		const enemy = this._enemyData();
		const type = Number(enemy?.type ?? 0);
		if (this._isStudyNpc(type)) {
			return this._systemTextMatrixRow(GMUD_SYSTEM.menu_type, 3, DEFAULT_NPC_MENUS[3]);
		}
		if (type > 0) {
			return this._systemTextMatrixRow(GMUD_SYSTEM.menu_type, 2, DEFAULT_NPC_MENUS[2]);
		}
		if (type === -1) {
			return this._systemTextMatrixRow(GMUD_SYSTEM.menu_type, 1, DEFAULT_NPC_MENUS[1]);
		}
		return this._systemTextMatrixRow(GMUD_SYSTEM.menu_type, 0, DEFAULT_NPC_MENUS[0]);
	}

	private _startNonNpcEvent(): void {
		switch (this._eventType) {
			case 1:
			case 2:
			case 3:
				this._startPickupEvent();
				return;
			case 4:
				this._startFishEvent();
				return;
			case 5:
				this._startDrinkWaterEvent();
				return;
			case 6:
				this._startGameHallEvent();
				return;
			case 7:
				this._startFreeWorkEvent();
				return;
			case 8:
				this._startBossEvent();
				return;
			case 9:
				this._startArrestBoardEvent();
				return;
			case 10:
				this._startSuicideEvent();
				return;
			case 11:
				this._startDrinkWineEvent();
				return;
			case 13:
				this._startTanTransferEvent();
				return;
			case 14:
				this._startMakeSwordEvent();
				return;
			case 15:
				this._startNewHomeEvent();
				return;
			case 16:
				this._startHomeTransferEvent();
				return;
			default:
				this._talkStep = 3;
				this._setHelpText("这个事件还没有接入");
				return;
		}
	}

	private _startPickupEvent(): void {
		const party = this._party ?? $game_party;
		const id = this._npcId;
		const amount = Math.max(1, Math.floor(this._eventNumber));
		const name = this._pickupName(this._eventType, id);
		switch (this._eventType) {
			case 1:
				party.gainItem(id, amount);
				break;
			case 2:
				party.gainWeapon(id, amount);
				break;
			case 3:
				party.gainArmor(id, amount);
				break;
		}
		this._talkStep = 3;
		this._setHelpText((GMUD_TEXT.find_item_text ?? "发现name。").replace("name", name));
	}

	private _startDrinkWaterEvent(): void {
		const actor = this._actor ?? $game_actor;
		actor?.gainHp(Math.max(0, actor.maxhp - actor.hp));
		this._talkStep = 3;
		this._setHelpText(GMUD_TEXT.drink_water_text ?? GMUD_TEXT.hp_recover ?? "你深深吸了口气，脸色看起来好多了！");
	}

	private _startFishEvent(): void {
		const actor = this._actor ?? $game_actor;
		if (!actor?.isEquipped(FISH_POLE_ARMOR_ID)) {
			this._talkStep = 3;
			this._setHelpText(this._textArrayEntry(
				GMUD_TEXT.fish_no_item,
				0,
				"你看着池塘的鱼，心想：要是现在有个钓竿该多好啊！",
			));
			return;
		}
		if (actor.hp <= 40) {
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.fish_no_hp ?? "现在体力不足，恐怕钓不了鱼。");
			return;
		}
		actor.gainHp(-40);
		this._fishStep = this._rng() < 0.5 ? 1 : 2;
		this._talkStep = 7;
		this._setHelpText(GMUD_TEXT.start_fish ?? "你开始钓鱼。");
	}

	private _startGameHallEvent(): void {
		this._gameStep = 1;
		this._talkStep = 10;
		this._setHelpText(GMUD_TEXT.game_hall_text ?? "想进去看看吗？");
		this._showConfirmWindow();
	}

	private _startFreeWorkEvent(): void {
		const task = $game_task;
		if (!task || task.freeWork !== this._npcId) {
			this._returnToMap();
			return;
		}
		if (!task.checkWorkHp()) {
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.work_tired_text ?? "你已经累得干不动活了。");
			return;
		}
		const workLines = this._nestedTextList(GMUD_TEXT.work_text, this._npcId - 1);
		const rewardText = formatRewardText(task.giveReward(20, 10, 50));
		task.freeWork = 0;
		this._startTextQueue([
			...workLines,
			GMUD_TEXT.finish_work_text ?? "费了老大力气，总算干完了！",
			rewardText,
		]);
	}

	private _startArrestBoardEvent(): void {
		this._talkStep = 3;
		this._setHelpText(this._wantedBoardText());
	}

	private _startDrinkWineEvent(): void {
		const party = this._party ?? $game_party;
		if (party.itemNumber(16) === 0) {
			this._returnToMapOnUpdate = true;
			return;
		}
		party.loseItem(16, 1);
		if ($game_task) {
			$game_task.wantedTime -= 10800;
			$game_task.stoneTime -= 10800;
		}
		this._talkStep = 3;
		this._setHelpText(GMUD_TEXT.drink_wine_text ?? "好困啊...ZZZ...");
	}

	private _startTanTransferEvent(): void {
		const coordinate = this._tanCoordinate(this._npcId, this._eventNumber);
		if (coordinate == null) {
			this._talkStep = 3;
			this._setHelpText("这个入口暂时无法通行。");
			return;
		}
		this._mapTransferOnUpdate = {
			mapId: this._npcId,
			x: coordinate[0],
			y: coordinate[1],
		};
	}

	private _startHomeTransferEvent(): void {
		const actor = this._actor ?? $game_actor;
		const position = this._homePosition(actor?.roomLevel ?? 1);
		if (position == null) {
			this._talkStep = 3;
			this._setHelpText("这个入口暂时无法通行。");
			return;
		}
		this._mapTransferOnUpdate = {
			mapId: position[0],
			x: position[1],
			y: position[2],
		};
	}

	private _startNewHomeEvent(): void {
		this._homeStep = 1;
		this._talkStep = 12;
		this._setHelpText(
			GMUD_TEXT.new_home_ask ??
			"这座山巍峨灵秀，似乎就是传说中的桃花源山，要冒险一探究竟吗？",
		);
		this._showConfirmWindow();
	}

	private _startMakeSwordEvent(): void {
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			this._returnToMapOnUpdate = true;
			return;
		}
		if (actor.inputName) {
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.have_sword ?? "你已经有一个了，别太贪心了。");
			return;
		}
		this._setHelpText(this._makeSwordText(actor));
		if (actor.swordType === -1) {
			this._talkStep = 11;
			this._makeSwordStep = 1;
			this._showSwordWindow();
			return;
		}
		this._talkStep = 11;
		this._makeSwordStep = 1;
		this._showConfirmWindow();
	}

	private _startBossEvent(): void {
		const bossId = this._bossId();
		const troopId = bossId + 195;
		this._startTextQueue(this._bossTextLines(bossId), () => {
			$game_temp.bossBattle = true;
			this._startBattle(0, troopId);
		});
	}

	private _startSuicideEvent(): void {
		this._setHelpText(GMUD_TEXT.suicide_text ?? "活得太没意思了，真想找根绳子上吊自杀。");
		const party = this._party ?? $game_party;
		if (party.weaponNumber(5) <= 0) {
			this._talkStep = 3;
			return;
		}
		this._suicideStep = 1;
		this._talkStep = 9;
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
		if (command === "交谈") {
			this._startTalk();
			return;
		}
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
		if (command === "查看") {
			this._showNpcStatus();
			return;
		}
		if (command === "拜师") {
			this._startTeacher();
			return;
		}
		this._helpWindow?.set_text("这个选项还没有接入");
	}

	private _startTalk(): void {
		this._hideNpcMenu();
		this._talkStep = 0;
		const task = $game_task;
		if (task?.visitId === this._npcId) {
			task.visitId = -1;
			this._talkStep = 3;
			this._helpWindow?.set_text(GMUD_TEXT.i_know_text ?? "我知道了，多谢来访！");
			return;
		}
		if (this._npcId === GU_YANWU_NPC_ID) {
			this._talkStep = 3;
			this._helpWindow?.set_text(this._rewardTalk());
			return;
		}
		if (this._npcId === CATCHER_NPC_ID) {
			this._talkStep = 3;
			this._helpWindow?.set_text(this._arrestTalk());
			return;
		}
		if (this._npcId === SWORD_SMITH_NPC_ID) {
			const swordTalk = this._swordTalk();
			if (swordTalk != null) {
				this._setHelpText(swordTalk);
				return;
			}
		}
		const taskTalk = this._taskTalk();
		if (taskTalk != null) {
			if (this._talkStep === 0) {
				this._talkStep = 3;
			}
			this._helpWindow?.set_text(taskTalk);
			return;
		}
		this._talkStep = 1;
		this._helpWindow?.set_text(this._commonTalk());
	}

	private _updateTalk(input: Input): void {
		if (this._talkStep === 2) {
			this._updateQuestChoice(input);
			return;
		}
		if (this._talkStep === 4) {
			this._updateFindTaskChoice(input);
			return;
		}
		if (this._talkStep === 5) {
			this._updateEnterSword(input);
			return;
		}
		if (this._talkStep === 6) {
			this._updateSwordChallengeChoice(input);
			return;
		}
		if (this._talkStep === 7) {
			this._updateFish(input);
			return;
		}
		if (this._talkStep === 8) {
			this._updateTextQueue(input);
			return;
		}
		if (this._talkStep === 9) {
			this._updateSuicide(input);
			return;
		}
		if (this._talkStep === 10) {
			this._updateGameHall(input);
			return;
		}
		if (this._talkStep === 11) {
			this._updateMakeSword(input);
			return;
		}
		if (this._talkStep === 12) {
			this._updateNewHome(input);
			return;
		}
		if (this._talkStep === 13) {
			this._updateNewHomeStep(input);
			return;
		}
		if (!input.trigger("B") && !input.trigger("C")) {
			return;
		}
		if (this._talkStep === 1) {
			const quest = TASK_DATA.questForNpc(this._npcId);
			if (quest && $game_task?.checkQuest(quest)) {
				this._showQuestChoice();
				return;
			}
		}
		this._returnToMap();
	}

	private _updateFish(input: Input): void {
		if (!input.trigger("B") && !input.trigger("C")) {
			return;
		}
		const party = this._party ?? $game_party;
		switch (this._fishStep) {
			case 1:
				this._setHelpText(this._textArrayEntry(
					GMUD_TEXT.fish_suc,
					0,
					"浮子猛然沉了下去，你手疾眼快，一提钓竿，有了！",
				));
				this._fishStep = party.itemNumber(FISH_BASKET_ITEM_ID) === 0 ? 3 : 4;
				return;
			case 2:
				this._talkStep = 3;
				this._setHelpText(GMUD_TEXT.fish_fail ?? "过了很久也没有鱼上钩。");
				return;
			case 3:
				this._talkStep = 3;
				this._setHelpText(this._textArrayEntry(
					GMUD_TEXT.fish_no_item,
					1,
					"你猛然想起：坏了，没带鱼篓！",
				));
				return;
			case 4:
				party.gainItem(FISH_ITEM_ID, 1);
				this._talkStep = 3;
				this._setHelpText(this._textArrayEntry(
					GMUD_TEXT.fish_suc,
					1,
					"你把鱼放进鱼篓，心里乐开了花！",
				));
				return;
			default:
				this._returnToMap();
				return;
		}
	}

	private _updateTextQueue(input: Input): void {
		if (!input.trigger("B") && !input.trigger("C")) {
			return;
		}
		this._textQueue.shift();
		const nextText = this._textQueue[0];
		if (nextText == null) {
			const onDone = this._textQueueDone;
			this._textQueueDone = null;
			if (onDone) {
				onDone();
			} else {
				this._returnToMap();
			}
			return;
		}
		this._setHelpText(nextText);
	}

	private _updateGameHall(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._gameStep === 1) {
			if (this._confirmWindow?.index !== 0) {
				this._returnToMap();
				return;
			}
			if (this._confirmWindow) {
				this._confirmWindow.active = false;
				this._confirmWindow.visible = false;
			}
			this._setHelpText(GMUD_TEXT.play_what_text ?? "你想玩什么？");
			this._showGameWindow();
			this._gameStep = 2;
			return;
		}
		const gameIndex = this._gameWindow?.index ?? 2;
		if (gameIndex === 0) {
			this._startDanceGame();
			return;
		}
		if (gameIndex === 1) {
			this._startThrowBallGame();
			return;
		}
		this._returnToMap();
	}

	private _startDanceGame(): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		void import("./Scene_Dance").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_Dance(
					registry.graphics,
					this._input ?? $input,
					registry,
					this._actor ?? $game_actor,
					this.phaserScene,
				);
			}
		});
	}

	private _startThrowBallGame(): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		void import("./Scene_ThrowBall").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_ThrowBall(
					registry.graphics,
					this._input ?? $input,
					registry,
					this._actor ?? $game_actor,
					this.phaserScene,
				);
			}
		});
	}

	private _updateMakeSword(input: Input): void {
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			this._returnToMap();
			return;
		}
		if (this._makeSwordStep === 3) {
			this._updateSwordNameInput(input, actor);
			return;
		}
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._makeSwordStep === 2) {
			if (this._confirmWindow?.index === 0) {
				this._showSwordNameWindow();
			} else {
				this._finishCustomSword(actor);
				this._returnToMap();
			}
			return;
		}
		if (actor.swordType === -1) {
			actor.swordType = this._swordWindow?.index ?? 0;
			actor.inputName = true;
			if (this._swordWindow) {
				this._swordWindow.active = false;
				this._swordWindow.visible = false;
			}
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.sword_is_making ?? "你的武器正在铸造！");
			return;
		}
		if (this._confirmWindow?.index !== 0) {
			this._returnToMap();
			return;
		}
		const needExp = this._makeSwordNeedExp(actor);
		const needGold = this._makeSwordNeedGold(actor);
		const party = this._party ?? $game_party;
		if (actor.exp < needExp) {
			this._hideConfirmWindow();
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.sword_no_exp ?? "从上次铸造至今，你江湖历练还不够呀！");
			return;
		}
		if (party.gold < needGold) {
			this._hideConfirmWindow();
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.sword_no_gold ?? "铸造要花钱的。");
			return;
		}
		if (actor.equips[0]?.id === 31) {
			this._hideConfirmWindow();
			this._talkStep = 3;
			this._setHelpText(GMUD_TEXT.sword_unequip ?? "你必须先放下自制的武器才能铸造。");
			return;
		}
		party.loseGold(needGold);
		this._refreshSwordData(actor);
		this._setHelpText(GMUD_TEXT.rename_sword ?? "铸造成功！要给你的新武器重新起名吗？");
		this._showConfirmWindow();
		this._makeSwordStep = 2;
	}

	private _updateSwordNameInput(input: Input, actor: Game_Actor): void {
		this._captureSwordNameInput(input);
		this._syncSwordNameWindow();
		if (!input.trigger("C")) {
			return;
		}
		if (this._nameWindow?.index !== 1) {
			return;
		}
		if (!this._isValidSwordName(this._swordNameInput)) {
			this._setHelpText(GMUD_SYSTEM.name_error ?? "输入错误，请重新输入。");
			return;
		}
		actor.swordName = this._swordNameInput;
		this._finishCustomSword(actor);
		this._returnToMap();
	}

	private _updateNewHome(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._homeStep !== 1 || this._confirmWindow?.index !== 0) {
			this._returnToMap();
			return;
		}
		this._hideConfirmWindow();
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			this._returnToMap();
			return;
		}
		const homeResult = this._randomInt(30 + actor.luck) + (actor.haveNewHome ? 30 : 0);
		if (homeResult < 30) {
			this._homeStep = 2;
			this._startTextQueue([
				this._textArrayEntry(
					GMUD_TEXT.new_home_fail,
					0,
					"你奋不顾身的向上爬去，结果手一滑，从山上摔了下来。",
				),
				this._textArrayEntry(
					GMUD_TEXT.new_home_fail,
					1,
					"你的眼前一黑，接着什么也不知道了……",
				),
			]);
			return;
		}
		this._homeStep = actor.haveNewHome ? 7 : 4;
		if (!actor.haveNewHome) {
			this._startTextQueue([
				GMUD_TEXT.new_home_top ?? "你奋力向上爬去，总算爬上了山顶。",
			], () => this._showDirectionChoice());
			return;
		}
		const welcomeHomeText = this._textArrayEntry(
			GMUD_TEXT.welcome_home,
			0,
			"远远看见老管家跑了过来，总算把您盼回来了。",
		);
		this._startTextQueue([
			GMUD_TEXT.new_home_top ?? "你奋力向上爬去，总算爬上了山顶。",
			GMUD_TEXT.step_success ?? "你小心翼翼地向前走着，背后留下一连串的脚印……",
			GMUD_TEXT.see_new_home ?? "你的眼前忽然一亮，只见前面有一个山谷。",
			...this._helpWindowPages(welcomeHomeText),
		], () => this._moveToMap(57, 9, 13));
	}

	private _showDirectionChoice(): void {
		this._homeStep = 5;
		this._talkStep = 13;
		this._setHelpText(GMUD_TEXT.step_ask ?? "山顶银妆素裹，放眼望去，映入眼帘的都是一片白色。");
		this._showStepWindow();
	}

	private _updateNewHomeStep(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._homeStep !== 5) {
			this._returnToMap();
			return;
		}
		const direction = this._stepWindow?.index ?? 0;
		this._hideStepWindow();
		if (this._randomInt(5) === 0) {
			this._homeStep = 9;
			this._startTextQueue([
				GMUD_TEXT.step_fail ?? "你战战兢兢地迈出了一步，结果一不小心滑倒在地。",
			], () => this._showDirectionChoice());
			return;
		}
		if (this._randomInt(4) !== direction) {
			this._stepNum += 1;
		}
		if (this._stepNum >= 5) {
			this._homeStep = 6;
			this._startTextQueue([
				GMUD_TEXT.see_new_home ?? "你的眼前忽然一亮，只见前面有一个山谷。",
				this._textArrayEntry(
					GMUD_TEXT.welcome_home,
					1,
					"突然从路边跳出一个人，嘴里大喝一声，哪里来的兔崽子，拿命来！",
				),
			], () => this._startBattle(0, 162));
			return;
		}
		this._startTextQueue([
			GMUD_TEXT.step_success ?? "你小心翼翼地向前走着，背后留下一连串的脚印……",
		], () => this._showDirectionChoice());
	}

	private _updateSuicide(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._suicideStep === 1) {
			this._setHelpText(GMUD_TEXT.suicide_ask ?? "如果您选择上吊自杀，您的资料就永远删除了！请务必考虑清楚！！");
			this._ensureConfirmWindow();
			this._showConfirmWindow();
			this._suicideStep = 2;
			return;
		}
		if (this._confirmWindow?.index === 0) {
			clearAllSaves();
			this._switchToTitle();
			return;
		}
		this._returnToMap();
	}

	private _showQuestChoice(): void {
		const questTalk = this._questTalk(0);
		if (questTalk == null) {
			this._returnToMap();
			return;
		}
		this._talkStep = 2;
		this._helpWindow?.set_text(questTalk);
		if (this._confirmWindow) {
			this._confirmWindow.index = 0;
			this._confirmWindow.visible = true;
			this._confirmWindow.active = true;
		}
	}

	private _updateQuestChoice(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._confirmWindow?.index === 0) {
			const quest = TASK_DATA.questForNpc(this._npcId);
			if (quest) {
				this._finishQuest(quest);
			}
			this._confirmWindow.active = false;
			this._confirmWindow.visible = false;
			this._talkStep = 3;
			this._helpWindow?.set_text(this._questTalk(1) ?? "");
			return;
		}
		this._returnToMap();
	}

	private _updateFindTaskChoice(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._confirmWindow?.index !== 0) {
			this._returnToMap();
			return;
		}
		this._finishFindTask();
		if (this._confirmWindow) {
			this._confirmWindow.active = false;
			this._confirmWindow.visible = false;
		}
		this._talkStep = 3;
		this._helpWindow?.set_text(GMUD_TEXT.finish_task_text ?? "你完成了任务，去顾炎武处领赏吧。");
	}

	private _finishQuest(quest: QuestTuple): void {
		const [need, reward] = quest;
		const party = this._party ?? $game_party;
		if (need[0] === 1) {
			this._gainQuestItem(party, need[1], need[2], -need[3]);
		}
		this._gainQuestItem(party, reward[0], reward[1], reward[2]);
	}

	private _taskTalk(): string | null {
		const task = $game_task;
		if (!task) {
			return null;
		}
		if (this._npcId !== 6 && this._npcId !== 10 && this._npcId !== 26) {
			return null;
		}
		const actor = this._actor ?? $game_actor;
		if (this._npcId === 26 && (actor?.morals ?? 128) >= 128) {
			return GMUD_TEXT.no_kill_task ?? "最讨厌伪君子了，马上从我面前消失！";
		}
		if (task.finishFlag) {
			return GMUD_TEXT.has_reward_text ?? "看你红光满面，还是先去顾炎武处领赏吧。";
		}
		if (this._npcId === 6) {
			if (task.visitId > 0) {
				return this._taskUnfinishedText(0, task.visitName, "老夫不是说过请去拜见name的吗？");
			}
			if (task.visitId === -1) {
				task.visitId = 0;
				task.completeTask(1);
				return GMUD_TEXT.finish_task_text ?? "你完成了任务，去顾炎武处领赏吧。";
			}
			return this._setNewTask(1, 0, "请速去拜见name！");
		}
		if (this._npcId === 10) {
			if (task.findId > 0) {
				if (this._taskItemNumber(task.findType, task.findId) >= 1) {
					this._talkStep = 4;
					this._showConfirmWindow();
					return (GMUD_TEXT.woman_ask ?? "使用item完成任务吗？")
						.replace("item", task.findName);
				}
				return this._taskUnfinishedText(1, task.findName, "妾身还盼着您的name呢！");
			}
			return this._setNewTask(2, 1, "今天妾身想请人去找name，能否帮个忙？");
		}
		if (this._npcId === 26) {
			if (task.killId > 0) {
				return this._taskUnfinishedText(2, task.killName, "老夫不是让你解决name吗？");
			}
			if (task.killId === -1) {
				task.killId = 0;
				task.completeTask(3);
				return GMUD_TEXT.finish_task_text ?? "你完成了任务，去顾炎武处领赏吧。";
			}
			return this._setNewTask(3, 2, "老夫夜观天象，name阳寿已尽，你去解决他！");
		}
		return null;
	}

	private _setNewTask(type: 1 | 2 | 3, textIndex: number, fallback: string): string {
		const name = $game_task?.setTask(type);
		if (name == null) {
			return GMUD_TEXT.no_npc_live ?? "什么？你把人杀光了？I服了YOU！";
		}
		return this._textArrayEntry(GMUD_TEXT.give_task_text, textIndex, fallback)
			.replace("name", name);
	}

	private _taskUnfinishedText(index: number, name: string, fallback: string): string {
		return this._textArrayEntry(GMUD_TEXT.task_undo_text, index, fallback)
			.replace("name", name);
	}

	private _rewardTalk(): string {
		const task = $game_task;
		if (!task?.finishFlag) {
			return GMUD_TEXT.gu_no_reward ?? "努力吧，干活儿去吧！";
		}
		return formatRewardText(task.taskReward());
	}

	private _arrestTalk(): string {
		const actor = this._actor ?? $game_actor;
		const task = $game_task;
		if ((actor?.morals ?? 128) < 128) {
			return GMUD_TEXT.you_bad_text ?? "你不是通缉犯吗？来人，给我拿下！";
		}
		if (!task) {
			return GMUD_TEXT.no_bad_task ?? "多谢，奸邪暂时已经除尽了，先歇息一下吧！";
		}
		if (task.wantedPlace > 0) {
			if (!task.wantedExpired()) {
				return (GMUD_TEXT.bad_undo_text ?? "在下不是请你去收服name的吗？")
					.replace("name", task.wantedName);
			}
			task.wantedCount = Math.max(0, task.wantedCount - 1);
			return this._setNewBadman();
		}
		if (!task.wantedCooldownReady()) {
			return GMUD_TEXT.no_bad_task ?? "多谢，奸邪暂时已经除尽了，先歇息一下吧！";
		}
		return this._setNewBadman();
	}

	private _swordTalk(): string | null {
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			return null;
		}
		if (
			actor.killList.includes(SWORD_CHALLENGE_NPC_ID) ||
			actor.exp < SWORD_CHALLENGE_EXP_REQUIREMENT
		) {
			return null;
		}
		if (actor.swordBattle) {
			this._talkStep = 5;
			return GMUD_TEXT.enter_sword ?? "呵呵，我的铸剑谷随时对你开放！";
		}
		this._talkStep = 6;
		this._showConfirmWindow();
		return GMUD_TEXT.sword_ask ?? "你也想进我的铸剑谷吗？";
	}

	private _updateEnterSword(input: Input): void {
		if (!input.trigger("B") && !input.trigger("C")) {
			return;
		}
		const registry = this._registry;
		if (!registry) {
			return;
		}
		registry.$scene = new Scene_Map(
			registry.graphics,
			67,
			9,
			11,
			this.phaserScene,
			registry,
		);
	}

	private _updateSwordChallengeChoice(input: Input): void {
		if (input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (!input.trigger("C")) {
			return;
		}
		if (this._confirmWindow?.index === 0) {
			this._startBattle(1, SWORD_CHALLENGE_NPC_ID);
			return;
		}
		this._returnToMap();
	}

	private _setNewBadman(): string {
		const wantedData = $game_task?.setBadman($game_temp);
		if (!wantedData || !$game_task) {
			return GMUD_TEXT.no_bad_task ?? "多谢，奸邪暂时已经除尽了，先歇息一下吧！";
		}
		return (GMUD_TEXT.give_bad_text ?? "近有恶人『name』在place为非作歹，请速去为民除害！")
			.replace("name", $game_task.wantedName)
			.replace("place", this._mapName($game_task.wantedPlace));
	}

	private _mapName(mapId: number): string {
		const data = (mapInfosJson as Record<string, { name?: string } | undefined>)[String(mapId)];
		return data?.name ?? `地图${mapId}`;
	}

	private _tanCoordinate(mapId: number, index: number): readonly [number, number] | null {
		const coordinates = TASK_DATA.tanMapXy.get(mapId);
		if (!Array.isArray(coordinates)) {
			return null;
		}
		const entry = coordinates[Math.max(0, Math.floor(index))];
		if (!Array.isArray(entry) || entry.length < 2) {
			return null;
		}
		const x = Number(entry[0]);
		const y = Number(entry[1]);
		if (!Number.isFinite(x) || !Number.isFinite(y)) {
			return null;
		}
		return [Math.floor(x), Math.floor(y)];
	}

	private _homePosition(roomLevel: number): readonly [number, number, number] | null {
		const positions = GMUD_SYSTEM.home_position;
		if (!Array.isArray(positions) || positions.length === 0) {
			return null;
		}
		const index = Math.min(
			positions.length - 1,
			Math.max(0, Math.floor(roomLevel) - 1),
		);
		const entry = positions[index];
		if (!Array.isArray(entry) || entry.length < 3) {
			return null;
		}
		const mapId = Number(entry[0]);
		const x = Number(entry[1]);
		const y = Number(entry[2]);
		if (!Number.isFinite(mapId) || !Number.isFinite(x) || !Number.isFinite(y)) {
			return null;
		}
		return [Math.floor(mapId), Math.floor(x), Math.floor(y)];
	}

	private _systemTextList(value: unknown, fallback: readonly string[]): string[] {
		if (!Array.isArray(value)) {
			return [...fallback];
		}
		const entries = value
			.map((entry) => String(entry ?? ""))
			.filter((entry) => entry.length > 0);
		return entries.length > 0 ? entries : [...fallback];
	}

	private _systemTextMatrixRow(value: unknown, index: number, fallback: readonly string[]): string[] {
		if (!Array.isArray(value)) {
			return [...fallback];
		}
		return this._systemTextList(value[index], fallback);
	}

	private _commonTalk(): string {
		const talks = this._talkList(GMUD_TEXT.sp_talk_text?.[String(this._npcId)])
			?? this._talkList(GMUD_TEXT.normal_talk)
			?? [DEFAULT_NORMAL_TALK];
		return String(talks[0] ?? DEFAULT_NORMAL_TALK)
			.split("name")
			.join(this._enemyData()?.name ?? "");
	}

	private _questTalk(index: number): string | null {
		return this._talkList(GMUD_TEXT.quest_talk?.[String(this._npcId)])?.[index] ?? null;
	}

	private _talkList(value: unknown): string[] | null {
		if (!Array.isArray(value)) {
			return null;
		}
		const result = value.map((entry) => String(entry ?? "")).filter((entry) => entry.length > 0);
		return result.length > 0 ? result : null;
	}

	private _textArrayEntry(value: unknown, index: number, fallback: string): string {
		const list = this._talkList(value);
		return list?.[index] ?? fallback;
	}

	private _nestedTextList(value: unknown, index: number): string[] {
		if (!Array.isArray(value)) {
			return [];
		}
		const entry = value[index];
		if (!Array.isArray(entry)) {
			return [];
		}
		return entry.map((line) => String(line ?? "")).filter((line) => line.length > 0);
	}

	private _startTextQueue(lines: string[], onDone: (() => void) | null = null): void {
		this._textQueue = lines.filter((line) => line.length > 0);
		this._textQueueDone = onDone;
		const firstText = this._textQueue[0];
		if (firstText == null) {
			this._textQueueDone = null;
			this._talkStep = 3;
			this._setHelpText("");
			return;
		}
		this._talkStep = 8;
		this._setHelpText(firstText);
	}

	private _helpWindowPages(text: string): string[] {
		const lineLimit = 19;
		const chars = [...text];
		const pages: string[] = [];
		let start = 0;
		while (start < chars.length) {
			let splitAt = Math.min(start + lineLimit, chars.length);
			splitAt = this._adjustHelpWindowSplit(chars, splitAt);
			let end = Math.min(splitAt + lineLimit, chars.length);
			end = this._adjustHelpWindowSplit(chars, end);
			const firstLine = chars.slice(start, splitAt).join("");
			const secondLine = chars.slice(splitAt, end).join("");
			pages.push(secondLine.length > 0 ? `${firstLine}\n${secondLine}` : firstLine);
			start = end;
		}
		return pages.length > 0 ? pages : [text];
	}

	private _adjustHelpWindowSplit(chars: string[], index: number): number {
		if (index <= 0 || index >= chars.length) {
			return index;
		}
		const previous = chars[index - 1];
		const next = chars[index];
		if (
			(previous === "老" && next === "管") ||
			(previous === "总" && next === "算")
		) {
			return index - 1;
		}
		return index;
	}

	private _bossId(): number {
		const actor = this._actor ?? $game_actor;
		if ((actor?.morals ?? 128) >= 160) {
			return 1;
		}
		if ((actor?.morals ?? 128) < 100 && actor?.killList.includes(125)) {
			return 2;
		}
		return 0;
	}

	private _bossTextLines(bossId: number): string[] {
		const source = Array.isArray(GMUD_TEXT.boss_text)
			? GMUD_TEXT.boss_text[bossId]
			: null;
		if (!Array.isArray(source)) {
			return ["最终的敌人出现了。"];
		}
		const result: string[] = [];
		for (let index = 0; index < source.length; index += 2) {
			const text = source[index + 1];
			if (text != null && String(text).length > 0) {
				result.push(String(text));
			}
		}
		return result.length > 0 ? result : ["最终的敌人出现了。"];
	}

	private _wantedBoardText(): string {
		const actor = this._actor ?? $game_actor;
		const task = $game_task;
		let name = "";
		let place = "";
		let template = GMUD_TEXT.no_wanted_text ?? "本镇治安良好。";
		if ((actor?.morals ?? 128) < 128) {
			name = actor?.name ?? "";
			place = this._mapName($game_map?.mapId || 1);
			template = GMUD_TEXT.wanted_text ?? "悬赏缉拿人犯『name』。";
		} else if (task && task.wantedPlace > 0) {
			name = task.wantedName;
			place = this._mapName(task.wantedPlace);
			template = GMUD_TEXT.wanted_text ?? "悬赏缉拿人犯『name』。";
		}
		return template.replace("name", name).replace("place", place);
	}

	private _makeSwordText(actor: Game_Actor): string {
		const welcome = GMUD_TEXT.welcome_sword ?? "欢迎来到铸剑谷！";
		if (actor.swordType === -1) {
			return `${welcome}${GMUD_TEXT.choose_type ?? "你想要铸造什么兵器？"}`;
		}
		return `${welcome}你的『${actor.swordName || "自制武器"}』\n` +
			`经验：${this._makeSwordNeedExp(actor)}  金钱：${this._makeSwordNeedGold(actor)}`;
	}

	private _makeSwordNeedExp(actor: Game_Actor): number {
		return (actor.swordTimes + 1) * 100000;
	}

	private _makeSwordNeedGold(actor: Game_Actor): number {
		return Math.floor(actor.exp / 2);
	}

	private _refreshSwordData(actor: Game_Actor): void {
		let randFactor = this._randomInt(100);
		const nBase = Math.floor(Math.min(actor.exp, 1100000) / 20000) - 5;
		const c = nBase * 2;
		const b = 20;
		const firstFactor = this._newSwordFactor(nBase, b, c);
		const judge = firstFactor > 0 ? this._randomInt(firstFactor) : 0;
		let factor = this._newSwordFactor(19, b, c);
		let rank = factor < judge ? 20 : 1;
		while (this._newSwordFactor(rank, b, c) < judge) {
			rank += 1;
		}
		actor.sword1 = Math.max(rank, 0) * 5 + this._randomInt(5);
		actor.sword2 = 0;
		randFactor = this._randomInt(Math.max(1, 100 - randFactor)) + actor.luck;
		let suffix = Math.min(randFactor - 80, 40);
		if (suffix >= 0) {
			actor.sword2 = Math.floor(suffix / 10) * 3 + (this._randomInt(4) + 1) * 100;
		}
		actor.sword3 = 0;
		randFactor = this._randomInt(Math.max(1, 100 - randFactor));
		if (randFactor >= 20) {
			suffix = Math.min(randFactor + actor.luck - 40, 80);
			if (suffix >= 0) {
				actor.sword3 = Math.floor(suffix / 20) * 5 + (this._randomInt(5) + 1) * 100;
			}
		}
	}

	private _newSwordFactor(a: number, b: number, c: number): number {
		return Math.floor(((a - 1) * a * c) / 4 + a * b);
	}

	private _randomInt(maxExclusive: number): number {
		const max = Math.max(1, Math.floor(maxExclusive));
		return Math.floor(this._rng() * max);
	}

	private _showConfirmWindow(): void {
		this._ensureConfirmWindow();
		if (this._confirmWindow) {
			this._confirmWindow.index = 0;
			this._confirmWindow.visible = true;
			this._confirmWindow.active = true;
		}
	}

	private _hideConfirmWindow(): void {
		if (this._confirmWindow) {
			this._confirmWindow.active = false;
			this._confirmWindow.visible = false;
		}
	}

	private _ensureConfirmWindow(): WindowCommand {
		if (!this._confirmWindow) {
			this._confirmWindow = new WindowCommand(200, 416, 240, 64, [
				"确定",
				"放弃",
			]);
			this._confirmWindow.column_max = 2;
			this._confirmWindow.active = false;
			this._confirmWindow.visible = false;
			this._confirmWindow.z = 800;
			if (this.phaserScene) {
				this._confirmWindow.bindScene(this.phaserScene);
			}
		}
		return this._confirmWindow;
	}

	private _showGameWindow(): void {
		const window = this._ensureGameWindow();
		window.index = 0;
		window.visible = true;
		window.active = true;
	}

	private _ensureGameWindow(): WindowCommand {
		if (!this._gameWindow) {
			this._gameWindow = new WindowCommand(
				80,
				416,
				480,
				64,
				this._systemTextList(GMUD_SYSTEM.game_choice, ["跳舞毯", "投铅球", "放弃"]),
			);
			this._gameWindow.column_max = 3;
			this._gameWindow.active = false;
			this._gameWindow.visible = false;
			this._gameWindow.z = 800;
			if (this.phaserScene) {
				this._gameWindow.bindScene(this.phaserScene);
			}
		}
		return this._gameWindow;
	}

	private _showSwordWindow(): void {
		const window = this._ensureSwordWindow();
		window.index = 0;
		window.visible = true;
		window.active = true;
	}

	private _ensureSwordWindow(): WindowCommand {
		if (!this._swordWindow) {
			this._swordWindow = new WindowCommand(
				80,
				416,
				480,
				64,
				this._systemTextList(GMUD_SYSTEM.sword_menu, ["剑", "刀", "杖", "鞭"]),
			);
			this._swordWindow.column_max = 4;
			this._swordWindow.active = false;
			this._swordWindow.visible = false;
			this._swordWindow.z = 800;
			if (this.phaserScene) {
				this._swordWindow.bindScene(this.phaserScene);
			}
		}
		return this._swordWindow;
	}

	private _showSwordNameWindow(): void {
		this._hideConfirmWindow();
		this._makeSwordStep = 3;
		this._swordNameInput = "";
		const window = this._ensureNameWindow();
		window.index = 0;
		window.visible = true;
		window.active = true;
		this._syncSwordNameWindow();
		this._setHelpText(GMUD_SYSTEM.weapon_title ?? "请输入自制武器名称：");
	}

	private _ensureNameWindow(): WindowCommand {
		if (!this._nameWindow) {
			this._nameWindow = new WindowCommand(
				160,
				192,
				320,
				96,
				this._systemTextList(GMUD_SYSTEM.set_weapon_name, ["名称：------", "确认"]),
			);
			this._nameWindow.active = false;
			this._nameWindow.visible = false;
			this._nameWindow.z = 800;
			if (this.phaserScene) {
				this._nameWindow.bindScene(this.phaserScene);
			}
		}
		return this._nameWindow;
	}

	private _syncSwordNameWindow(): void {
		const window = this._nameWindow;
		if (!window) {
			return;
		}
		const commands = this._systemTextList(GMUD_SYSTEM.set_weapon_name, ["名称：------", "确认"]);
		const label = commands[0] ?? "名称：------";
		const displayName = this._swordNameInput.length > 0 ? this._swordNameInput : "------";
		window.change_item(
			0,
			label.includes("------") ? label.replace("------", displayName) : `${label}${displayName}`,
		);
		window.change_item(1, commands[1] ?? "确认");
	}

	private _captureSwordNameInput(input: Input): void {
		for (let index = 0; index < 26; index += 1) {
			const code = `Key${String.fromCharCode(65 + index)}`;
			if (
				input.triggerRaw(code) &&
				[...this._swordNameInput].length < MAX_SWORD_NAME_LENGTH
			) {
				this._swordNameInput += String.fromCharCode(65 + index);
			}
		}
		if (input.trigger("BACKSPACE")) {
			this._swordNameInput = [...this._swordNameInput].slice(0, -1).join("");
		}
	}

	private _isValidSwordName(name: string): boolean {
		const length = [...name].length;
		if (length === 0 || length > MAX_SWORD_NAME_LENGTH) {
			return false;
		}
		return !weaponsJson.slice(1, CUSTOM_SWORD_WEAPON_ID).some((entry) => {
			const weapon = entry as NamedData | null;
			return weapon?.name === name;
		});
	}

	private _finishCustomSword(actor: Game_Actor): void {
		actor.inputName = false;
		actor.swordTimes += 1;
		const party = this._party ?? $game_party;
		if (party.weaponNumber(CUSTOM_SWORD_WEAPON_ID) === 0) {
			party.gainWeapon(CUSTOM_SWORD_WEAPON_ID, 1);
		}
	}

	private _showStepWindow(): void {
		const window = this._ensureStepWindow();
		window.index = 0;
		window.visible = true;
		window.active = true;
	}

	private _hideStepWindow(): void {
		if (this._stepWindow) {
			this._stepWindow.active = false;
			this._stepWindow.visible = false;
		}
	}

	private _ensureStepWindow(): WindowCommand {
		if (!this._stepWindow) {
			this._stepWindow = new WindowCommand(
				80,
				80,
				480,
				64,
				this._systemTextList(GMUD_SYSTEM.direction_menu, ["东", "南", "西", "北"]),
			);
			this._stepWindow.column_max = 4;
			this._stepWindow.active = false;
			this._stepWindow.visible = false;
			this._stepWindow.z = 800;
			if (this.phaserScene) {
				this._stepWindow.bindScene(this.phaserScene);
			}
		}
		return this._stepWindow;
	}

	private _setHelpText(text: string): void {
		const [line1, line2] = splitHelpText(text);
		this._helpWindow?.set_text(line1, line2);
	}

	private _finishFindTask(): void {
		const task = $game_task;
		if (!task || task.findId <= 0) {
			return;
		}
		this._gainQuestItem(this._party ?? $game_party, task.findType, task.findId, -1);
		task.findType = 0;
		task.findId = 0;
		task.completeTask(2);
	}

	private _taskItemNumber(type: TaskTargetType, id: number): number {
		const party = this._party ?? $game_party;
		switch (type) {
			case 1:
				return party.itemNumber(id);
			case 2:
				return party.weaponNumber(id);
			case 3:
				return party.armorNumber(id);
			case 0:
				return 0;
		}
	}

	private _gainQuestItem(
		party: Game_Party,
		type: TaskTargetType,
		id: number,
		amount: number,
	): void {
		switch (type) {
			case 1:
				party.gainItem(id, amount);
				break;
			case 2:
				party.gainWeapon(id, amount);
				break;
			case 3:
				party.gainArmor(id, amount);
				break;
			case 0:
				break;
		}
	}

	private _hideNpcMenu(): void {
		if (this._npcMenu) {
			this._npcMenu.active = false;
			this._npcMenu.visible = false;
		}
	}

	private _confirmCoupleMenu(): void {
		const actor = this._actor ?? $game_actor;
		if (!actor) {
			return;
		}
		switch (this._npcMenu?.index ?? 0) {
			case 0:
				if (actor.coupleKungfuList.length === 0) {
					this._startCoupleAccept();
					return;
				}
				this._switchToStudy(actor.coupleKungfuList);
				return;
			case 1:
				this._startCoupleTeach();
				return;
			case 2:
				this._startCoupleAccept();
				return;
			default:
				this._helpWindow?.set_text("这个选项还没有接入");
				return;
		}
	}

	private _startCoupleTeach(): void {
		this._marryStep = 2;
		this._coupleRequestedKungfuList = false;
		this._coupleRequestedPlayerCrc = false;
		this._couplePlayerCrcVerified = false;
		this._hideCoupleMenu();
		this._helpWindow?.set_text(COUPLE_NET_IP_TEXT);
	}

	private _startCoupleAccept(): void {
		this._marryStep = 5;
		this._coupleRequestedKungfuList = false;
		this._coupleRequestedPlayerCrc = false;
		this._couplePlayerCrcVerified = false;
		this._hideCoupleMenu();
		this._helpWindow?.set_text(COUPLE_NET_WAIT_TEXT);
	}

	private _hideCoupleMenu(): void {
		if (this._npcMenu) {
			this._npcMenu.active = false;
			this._npcMenu.visible = false;
		}
	}

	private _updateCoupleConnection(input: Input): void {
		if (input.trigger("B")) {
			this._marryStep = 3;
			this._helpWindow?.set_text(COUPLE_NET_CANCEL_TEXT);
			return;
		}
		if (this._marryStep === 3 && input.trigger("C")) {
			this._returnToMap();
			return;
		}
		if (this._marryStep === 2) {
			this._updateCoupleTeach();
			return;
		}
		if (this._marryStep === 5 || this._marryStep === 6) {
			this._updateCoupleAccept();
		}
	}

	private _updateCoupleTeach(): void {
		const message = this._receiveCoupleMessage();
		if (message == null) {
			return;
		}
		if (message === "request_player_crc") {
			const encoded = encodePlayerCrcMessage((this._actor ?? $game_actor)?.marryCrc);
			if (encoded == null) {
				this._sendCoupleMessage("error_player");
				this._helpWindow?.set_text(GMUD_TEXT.couple_no_match ?? "双方不是夫妻，无法传授。");
				this._marryStep = 3;
				return;
			}
			this._sendCoupleMessage(encoded);
			return;
		}
		if (message === "kf_list") {
			const actor = this._actor ?? $game_actor;
			const encoded = this._encodeCoupleKungfuList(actor);
			this._sendCoupleMessage(encoded);
			if (encoded === "kf_list0") {
				this._helpWindow?.set_text(this._noCoupleKungfuText("你"));
				this._marryStep = 3;
			}
			return;
		}
		if (message === "success") {
			this._helpWindow?.set_text(this._netInfoText(4, "传授成功！"));
			this._marryStep = 3;
			return;
		}
		if (message === "error_player") {
			this._helpWindow?.set_text(GMUD_TEXT.couple_no_match ?? "双方不是夫妻，无法传授。");
			this._marryStep = 3;
		}
	}

	private _updateCoupleAccept(): void {
		const message = this._receiveCoupleMessage();
		const actor = this._actor ?? $game_actor;
		if (this._needsCoupleCrc(actor) && !this._couplePlayerCrcVerified) {
			this._handleCoupleCrcHandshake(message, actor);
			return;
		}
		if (message == null) {
			if (!this._coupleRequestedKungfuList) {
				this._sendCoupleMessage("kf_list");
				this._coupleRequestedKungfuList = true;
			}
			return;
		}
		if (message === "error_player") {
			this._helpWindow?.set_text(GMUD_TEXT.couple_no_match ?? "双方不是夫妻，无法接受。");
			this._marryStep = 3;
			return;
		}
		if (message === "kf_list0") {
			this._helpWindow?.set_text(this._noCoupleKungfuText("对方"));
			this._marryStep = 3;
			return;
		}
		if (!message.startsWith("kf_list")) {
			this._sendCoupleMessage("kf_list");
			this._coupleRequestedKungfuList = true;
			return;
		}
		if (!actor) {
			return;
		}
		const list = this._decodeCoupleKungfuList(message);
		if (list.length === 0) {
			this._helpWindow?.set_text(this._noCoupleKungfuText("对方"));
			this._marryStep = 3;
			return;
		}
		actor.setCoupleKungfuList(list);
		this._sendCoupleMessage("success");
		this._helpWindow?.set_text(this._netInfoText(5, "接受成功！"));
		this._marryStep = 3;
	}

	private _needsCoupleCrc(actor: Game_Actor | undefined): boolean {
		return actor?.marryCrc != null;
	}

	private _handleCoupleCrcHandshake(
		message: string | null,
		actor: Game_Actor | undefined,
	): void {
		if (!actor) {
			return;
		}
		if (message == null) {
			this._requestCouplePlayerCrc(false);
			return;
		}
		if (message === "error_player") {
			this._helpWindow?.set_text(GMUD_TEXT.couple_no_match ?? "双方不是夫妻，无法接受。");
			this._marryStep = 3;
			return;
		}
		const result = verifyPlayerCrcMessage(message, actor.marryCrc);
		if (result === "invalid") {
			this._requestCouplePlayerCrc(true);
			return;
		}
		if (result === "mismatch") {
			this._sendCoupleMessage("error_player");
			this._helpWindow?.set_text(GMUD_TEXT.couple_no_match ?? "双方不是夫妻，无法接受。");
			this._marryStep = 3;
			return;
		}
		this._couplePlayerCrcVerified = true;
		this._coupleRequestedKungfuList = false;
	}

	private _requestCouplePlayerCrc(force: boolean): void {
		if (!force && this._coupleRequestedPlayerCrc) {
			return;
		}
		this._sendCoupleMessage("request_player_crc");
		this._coupleRequestedPlayerCrc = true;
	}

	private _receiveCoupleMessage(): string | null {
		const localMessage = this._coupleInbox.shift();
		if (localMessage != null) {
			return localMessage;
		}
		const networkMessage = this._coupleNetwork?.receive();
		if (typeof networkMessage === "string" && networkMessage.trim().length > 0) {
			return networkMessage.trim();
		}
		return null;
	}

	private _sendCoupleMessage(message: string): void {
		this._coupleOutbox.push(message);
		this._coupleNetwork?.send(message);
	}

	private _encodeCoupleKungfuList(actor: Game_Actor | undefined): string {
		const list = actor?.kungfuList ?? [];
		if (list.length === 0) {
			return "kf_list0";
		}
		return [
			"kf_list",
			...list.map((entry) => String(entry.id * 1000 + entry.level)),
		].join("|");
	}

	private _decodeCoupleKungfuList(message: string): KungfuTeachingTuple[] {
		const [, ...entries] = message.split("|");
		return entries
			.map((entry) => {
				const value = Number(entry);
				if (!Number.isFinite(value) || value <= 0) {
					return null;
				}
				const numeric = Math.floor(value);
				const kungfuId = Math.floor(numeric / 1000);
				const level = numeric % 1000;
				if (kungfuId <= 0 || level < 0) {
					return null;
				}
				return [kungfuId, level] as const;
			})
			.filter((entry): entry is KungfuTeachingTuple => entry != null);
	}

	private _netInfoText(index: number, fallback: string): string {
		const value = GMUD_TEXT.net_info;
		return Array.isArray(value) ? String(value[index] ?? fallback) : fallback;
	}

	private _noCoupleKungfuText(name: string): string {
		return this._netInfoText(6, "name什么都不会，无法传授！").replace("name", name);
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
		if (goods.length === 0 && !this._hasSellableInventory(party)) {
			this._helpWindow?.set_text("没有可卖的物品");
			return;
		}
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

	private _hasSellableInventory(party: Game_Party): boolean {
		const actor = party.actors[0];
		return party.inventory().some((slot) => {
			const entry = shopEntryFromInventory(slot);
			if (entry == null) {
				return false;
			}
			if (entry.type === "item" || !actor?.isEquipped(entry.id)) {
				return true;
			}
			return entry.count > 1;
		});
	}

	private _startBattle(battleType = 0, troopId = this._npcId): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		$game_temp.menuCalling = false;
		$game_temp.menuBeep = false;
		$game_temp.battleTroopId = troopId;
		$game_temp.mapBgm = $game_system.playingBgm;
		$game_system.bgmPlay(this._battleBgm(troopId));
		void import("./battle/Scene_Battle").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_Battle(
					registry.graphics,
					this._input ?? $input,
					registry,
					troopId,
					this.phaserScene,
					battleType,
				);
			}
		});
	}

	private _battleBgm(troopId: number): AudioFile | null {
		if ($game_temp.bossBattle && Array.isArray(GMUD_SYSTEM.boss_bgm)) {
			const index = Math.max(0, Math.floor(troopId) - 195);
			return this._audioFile(GMUD_SYSTEM.boss_bgm[index]);
		}
		return this._audioFile(GMUD_SYSTEM.battle_bgm);
	}

	private _audioFile(value: unknown): AudioFile | null {
		if (typeof value !== "object" || value == null) {
			return null;
		}
		const record = value as { name?: unknown; volume?: unknown; pitch?: unknown };
		const name = String(record.name ?? "");
		if (name.length === 0) {
			return null;
		}
		const volume = Number(record.volume ?? 100);
		const pitch = Number(record.pitch ?? 100);
		return {
			name,
			volume: Number.isFinite(volume) ? volume : 100,
			pitch: Number.isFinite(pitch) ? pitch : 100,
		};
	}

	private _showNpcStatus(): void {
		const enemy = this._enemyData();
		if (!enemy || !this._statusWindow || !this._npcMenu) {
			return;
		}
		this._npcMenu.active = false;
		this._npcMenu.visible = false;
		this._statusWindow.visible = true;
		this._statusLines = this._buildStatusLines(enemy);
		this._statusWindow.set_lines([...this._statusLines]);
	}

	private _buildStatusLines(enemy: EnemyData): string[] {
		const descriptions = this._descriptionLines(enemy.des_text);
		const replacements: Record<string, string> = {
			name: enemy.name ?? "",
			age: String(Math.max(1, Math.floor(this._numberValue(enemy.age) / 10))),
			lv: this._npcLevelLabel(enemy),
			attack: this._npcAttackLabel(enemy),
			item: this._npcItemText(enemy),
			des1: descriptions[0] ?? "",
			des2: descriptions[1] ?? "",
			des3: descriptions[2] ?? "",
			des4: descriptions[3] ?? "",
			des5: descriptions[4] ?? "",
		};
		return this._npcStatusTemplates().map((line) => this._replaceStatusTokens(line, replacements));
	}

	private _npcStatusTemplates(): string[] {
		const configured = this._systemTextList(GMUD_SYSTEM.npc_status_text, DEFAULT_NPC_STATUS_TEXT);
		return DEFAULT_NPC_STATUS_TEXT.map((fallback, index) => configured[index] ?? fallback);
	}

	private _replaceStatusTokens(line: string, replacements: Record<string, string>): string {
		let result = line;
		for (const [token, value] of Object.entries(replacements)) {
			result = result.split(token).join(value);
		}
		return result;
	}

	private _npcLevelLabel(enemy: EnemyData): string {
		const levels = this._systemTextList(GMUD_SYSTEM.levels, []);
		const index = this._npcLevelIndex(enemy);
		return levels[index] ?? String(index);
	}

	private _npcAttackLabel(enemy: EnemyData): string {
		const attackLabels = this._systemTextList(GMUD_SYSTEM.attack_lv, []);
		const index = this._npcAttackLevelIndex(enemy);
		return attackLabels[index] ?? String(index);
	}

	private _npcLevelIndex(enemy: EnemyData): number {
		const attack = this._npcAttackKungfuLevel(enemy);
		const dodge = this._npcEffectiveKungfuLevel(enemy, this._skillUseAt(enemy, 2) || 9);
		const parry = this._npcParryKungfuLevel(enemy);
		const effective = Math.floor((attack + Math.floor((dodge + parry) / 2)) / 3);
		return this._clamp(Math.floor(effective / 5), 0, 49);
	}

	private _npcAttackLevelIndex(enemy: EnemyData): number {
		const value = this._npcStr(enemy) + this._npcAtk(enemy) + Math.floor(this._numberValue(enemy.fp_plus) / 2);
		return this._clamp(Math.floor(value / 20), 0, 5);
	}

	private _npcStr(enemy: EnemyData): number {
		return this._numberValue(enemy.base_str ?? enemy.str)
			+ Math.floor(this._skillLevel(enemy, 2) / 10)
			+ this._equipBonus(enemy, "add_str");
	}

	private _npcAtk(enemy: EnemyData): number {
		return this._numberValue(enemy.base_atk ?? enemy.atk)
			+ this._equipBonus(enemy, "add_atk");
	}

	private _npcAttackKungfuLevel(enemy: EnemyData): number {
		if (this._numberValue(enemy.weapon_id) <= 0) {
			return this._npcEffectiveKungfuLevel(enemy, this._skillUseAt(enemy, 0) || 2);
		}
		return this._npcWeaponKungfuLevel(enemy);
	}

	private _npcWeaponKungfuLevel(enemy: EnemyData): number {
		if (this._npcWeaponMatchesKungfu(enemy)) {
			return this._npcEffectiveKungfuLevel(enemy, this._skillUseAt(enemy, 1));
		}
		return Math.floor(this._skillLevel(enemy, this._npcWeaponBasicKungfuId(enemy)) / 2);
	}

	private _npcParryKungfuLevel(enemy: EnemyData): number {
		return Math.floor(this._skillLevel(enemy, 10) / 2)
			+ this._skillLevel(enemy, this._skillUseAt(enemy, 4));
	}

	private _npcEffectiveKungfuLevel(enemy: EnemyData, kungfuId: number): number {
		if (kungfuId <= 0) {
			return 0;
		}
		const basicId = this._kungfuType(kungfuId) ?? 0;
		const basicLevel = Math.floor(this._skillLevel(enemy, basicId) / 2);
		const specialLevel = kungfuId >= 12 ? this._skillLevel(enemy, kungfuId) : 0;
		return basicLevel + specialLevel;
	}

	private _npcWeaponMatchesKungfu(enemy: EnemyData): boolean {
		const weaponId = this._numberValue(enemy.weapon_id);
		const kungfuId = this._skillUseAt(enemy, 1);
		if (weaponId <= 0 || kungfuId <= 0) {
			return false;
		}
		const weaponType = this._weaponType(weaponId);
		const kungfuType = this._kungfuType(kungfuId);
		return weaponType != null && kungfuType != null && weaponType === kungfuType - 3;
	}

	private _npcWeaponBasicKungfuId(enemy: EnemyData): number {
		const weaponType = this._weaponType(this._numberValue(enemy.weapon_id));
		return weaponType == null ? 0 : weaponType + 3;
	}

	private _skillUseAt(enemy: EnemyData, index: number): number {
		if (!Array.isArray(enemy.skill_use)) {
			return 0;
		}
		return Math.max(0, this._numberValue(enemy.skill_use[index]));
	}

	private _skillLevel(enemy: EnemyData, kungfuId: number): number {
		if (kungfuId <= 0 || !Array.isArray(enemy.skill_list)) {
			return 0;
		}
		for (const entry of enemy.skill_list) {
			if (!Array.isArray(entry) || entry.length < 2) {
				continue;
			}
			if (this._numberValue(entry[0]) === kungfuId) {
				return Math.max(0, this._numberValue(entry[1]));
			}
		}
		return 0;
	}

	private _weaponType(weaponId: number): number | null {
		const type = GMUD_WEAPONS[weaponId]?.type;
		if (type == null) {
			return null;
		}
		return this._numberValue(type);
	}

	private _kungfuType(kungfuId: number): number | null {
		const type = GMUD_KUNGFU[kungfuId]?.type;
		if (type == null) {
			return null;
		}
		return this._numberValue(type);
	}

	private _equipBonus(enemy: EnemyData, key: "add_atk" | "add_str"): number {
		const weaponId = this._numberValue(enemy.weapon_id);
		let value = weaponId > 0 ? this._numberValue(GMUD_WEAPONS[weaponId]?.[key]) : 0;
		for (const armorId of this._npcArmorIds(enemy)) {
			value += this._numberValue(GMUD_ARMORS[armorId]?.[key]);
		}
		return value;
	}

	private _npcArmorIds(enemy: EnemyData): number[] {
		return [enemy.item1, enemy.item2, enemy.item3, enemy.item4]
			.map((entry) => this._npcItemTuple(entry))
			.filter((entry): entry is [number, number] => entry != null)
			.filter(([type, id]) => type === 3 && id > 0)
			.map(([, id]) => id);
	}

	private _npcItemText(enemy: EnemyData): string {
		const names = this._npcItemNames(enemy);
		return names.length > 0 ? ` ${names.join(" ")} ` : " ";
	}

	private _numberValue(value: unknown): number {
		const number = Number(value);
		return Number.isFinite(number) ? Math.floor(number) : 0;
	}

	private _clamp(value: number, min: number, max: number): number {
		return Math.max(min, Math.min(max, value));
	}

	private _descriptionLines(value: unknown): string[] {
		if (!Array.isArray(value)) {
			return ["", "", "", "", ""];
		}
		return [0, 1, 2, 3, 4].map((index) => String(value[index] ?? ""));
	}

	private _npcItemNames(enemy: EnemyData): string[] {
		return this._npcItemEntries(enemy)
			.map((entry) => this._npcItemName(entry))
			.filter((name): name is string => name != null && name.length > 0);
	}

	private _npcItemEntries(enemy: EnemyData): [number, number][] {
		const entries: [number, number][] = [];
		const weaponId = this._numberValue(enemy.weapon_id);
		if (weaponId > 0) {
			entries.push([2, weaponId]);
		}
		const item1 = this._npcItemTuple(enemy.item1);
		if (item1 && item1[0] > 0) {
			entries.push(item1);
		}
		const npcId = this._numberValue(enemy.id ?? this._npcId);
		if (entries.length === 2 && npcId > 162 && npcId < 171) {
			entries.reverse();
		}
		for (const entry of [enemy.item2, enemy.item3, enemy.item4]) {
			const tuple = this._npcItemTuple(entry);
			if (tuple && tuple[0] > 0) {
				entries.push(tuple);
			}
		}
		return entries;
	}

	private _npcItemTuple(value: unknown): [number, number] | null {
		if (!Array.isArray(value)) {
			return null;
		}
		const type = Number(value[0]);
		const id = Number(value[1]);
		if (!Number.isFinite(type) || !Number.isFinite(id)) {
			return null;
		}
		return [Math.floor(type), Math.floor(id)];
	}

	private _npcItemName(value: [number, number]): string | null {
		const type = value[0];
		const id = value[1];
		if (id <= 0) {
			return null;
		}
		switch (Math.floor(type)) {
			case 1:
				return this._dataName(itemsJson, id);
			case 2:
				return this._dataName(weaponsJson, id);
			case 3:
				return this._dataName(armorsJson, id);
			default:
				return null;
		}
	}

	private _dataName(data: readonly unknown[], id: number): string {
		return String((data[Math.floor(id)] as NamedData | undefined)?.name ?? "");
	}

	private _pickupName(type: number, id: number): string {
		switch (type) {
			case 1:
				return this._dataName(itemsJson, id);
			case 2:
				return this._dataName(weaponsJson, id);
			case 3:
				return this._dataName(armorsJson, id);
			default:
				return "";
		}
	}

	private _startTeacher(): void {
		const actor = this._actor ?? $game_actor;
		const enemy = this._enemyData();
		if (!actor || !enemy) {
			return;
		}
		const schoolType = Math.max(0, Math.floor(Number(enemy.type ?? 0)));
		if (actor.classId === 9) {
			this._helpWindow?.set_text(this._textArrayEntry(
				GMUD_TEXT.have_school,
				0,
				HAVE_SCHOOL_TEXT[0],
			));
			return;
		}
		if (actor.classId !== 0 && actor.classId !== schoolType) {
			this._helpWindow?.set_text(this._textArrayEntry(
				GMUD_TEXT.have_school,
				1,
				HAVE_SCHOOL_TEXT[1],
			));
			return;
		}
		const result = this._teacherResult(actor);
		if (!result.success) {
			this._helpWindow?.set_text(result.text);
			return;
		}
		actor.teacherId = this._npcId;
		actor.classId = schoolType;
		const successText = GMUD_TEXT.baishi_suc ?? BAISHI_SUCCESS_TEXT;
		this._hideNpcMenu();
		this._startTextQueue([
			result.text,
			successText.replace("name", enemy.name ?? ""),
		]);
	}

	private _teacherResult(actor: Game_Actor): { success: boolean; text: string } {
		const need = this._teacherNeed(this._npcId);
		const texts = this._teacherTexts(this._npcId);
		let talkId = 0;
		let success = true;
		for (let index = 0; index < need.length; index += 1) {
			const group = need[index];
			let groupSuccess = false;
			for (let cursor = 0; cursor < group.length - 1; cursor += 2) {
				groupSuccess =
					groupSuccess || this._judgeTeacher(actor, group[cursor], group[cursor + 1]);
			}
			success = success && groupSuccess;
			if (!success) {
				talkId = index;
				break;
			}
		}
		if (success) {
			talkId = Math.max(0, texts.length - 1);
		}
		return {
			success,
			text: texts[talkId] ?? (success ? "好吧，我就收下你了。" : "你暂时还不符合拜师条件。"),
		};
	}

	private _teacherTexts(npcId: number): string[] {
		const source = GMUD_TEXT.baishi_text;
		if (source == null || typeof source !== "object" || Array.isArray(source)) {
			return [];
		}
		const value = (source as Record<string, unknown>)[String(npcId)];
		if (!Array.isArray(value)) {
			return [];
		}
		return value
			.map((entry) => typeof entry === "string" ? entry : null)
			.filter((entry): entry is string => entry != null);
	}

	private _teacherNeed(npcId: number): number[][] {
		const source = (gmudTaskJson as TeacherNeedData).teacher_need?.[String(npcId)];
		if (!Array.isArray(source)) {
			return [[0, 0]];
		}
		return source
			.map((group) => {
				if (!Array.isArray(group)) {
					return null;
				}
				const values = group
					.map((value) => Number(value))
					.filter((value) => Number.isFinite(value))
					.map((value) => Math.floor(value));
				return values.length >= 2 ? values : null;
			})
			.filter((group): group is number[] => group != null);
	}

	private _judgeTeacher(actor: Game_Actor, type: number, requirement: number): boolean {
		if (type === 0) {
			return true;
		}
		if (type >= 1 && type <= 56) {
			return actor.getKungfuLevel(type) >= requirement;
		}
		switch (type) {
			case -1:
				return actor.gender === requirement;
			case -2:
				return actor.maxsp >= requirement;
			case -3:
				return this._compareRequirement(actor.face, requirement);
			case -4:
				return this._compareRequirement(actor.strength, requirement);
			case -5:
				return this._compareRequirement(actor.naturalAgi, requirement);
			case -6:
				return this._compareRequirement(actor.intelligence, requirement);
			case -7:
				return this._compareRequirement(actor.bon, requirement);
			case -8:
				return this._compareRequirement(actor.baseStr, requirement);
			case -9:
				return this._compareRequirement(actor.baseAgi, requirement);
			case -10:
				return this._compareRequirement(actor.baseInt, requirement);
			case -11:
				return this._compareRequirement(actor.baseBon, requirement);
			case -12:
				return actor.maxmp >= requirement;
			default:
				return false;
		}
	}

	private _compareRequirement(value: number, requirement: number): boolean {
		return requirement < 0 ? value <= Math.abs(requirement) : value >= requirement;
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

	private _switchToTitle(): void {
		const registry = this._registry;
		if (!registry) {
			return;
		}
		void import("./Scene_Title").then((module) => {
			if (registry.$scene === this) {
				registry.$scene = new module.Scene_Title(
					this._input ?? $input,
					$game_system,
					registry,
					this._party ?? $game_party,
					$game_actors,
					this.phaserScene,
				);
			}
		});
	}

	private _moveToMap(mapId: number, x: number, y: number): void {
		const registry = this._registry;
		if (registry) {
			registry.$scene = new Scene_Map(
				registry.graphics,
				mapId,
				x,
				y,
				this.phaserScene,
				registry,
			);
			return;
		}
		$game_temp.playerTransferring = true;
		$game_temp.playerNewMapId = mapId;
		$game_temp.playerNewX = x;
		$game_temp.playerNewY = y;
		$game_temp.playerNewDirection = $game_player?.direction ?? 2;
	}

	private _enemyData(): EnemyData | undefined {
		if (
			this._npcId === 198 &&
			$game_task?.wantedPlace > 0 &&
			typeof $game_task.wantedData === "object" &&
			$game_task.wantedData != null
		) {
			return $game_task.wantedData as EnemyData;
		}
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
