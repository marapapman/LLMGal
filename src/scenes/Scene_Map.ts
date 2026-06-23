import { Scene } from "./Scene";
import type { Graphics } from "../rgss/Graphics";
import { Spriteset_Map } from "../systems/Spriteset_Map";
import { Interpreter } from "../systems/Interpreter";
import { createConfiguredCoupleNetwork } from "@systems/couple-websocket";
import type { SceneRegistry } from "./scene-registry";
import { Scene_Menu } from "./menu/Scene_Menu";
import { Scene_Battle } from "./battle/Scene_Battle";
import { Window_Message } from "../rgss/window/Window_Message";
import type { AudioFile } from "../data/Game_System";
import enemiesJson from "../../public/data/Enemies.json";
import gmudItemsJson from "../../public/data/GmudItem.json";
import gmudSystemJson from "../../public/data/GmudSystem.json";
import {
	$game_map,
	$game_player,
	$game_system,
	$game_temp,
	$game_party,
	$game_actors,
	$game_actor,
	$input,
	type EventCommand,
} from "../shell/globals";

interface StudySourceData {
	skill_list?: unknown;
}

type StudySkillTuple = readonly [number, number];

interface GmudSystemData {
	battle_bgm?: unknown;
	battle_start_se?: unknown;
}

const GMUD_SYSTEM = gmudSystemJson as GmudSystemData;

function audioFile(value: unknown): AudioFile | null {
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

export class Scene_Map extends Scene {
	private readonly _graphics: Graphics;
	private readonly _mapId: number;
	private readonly _startX: number;
	private readonly _startY: number;
	private _spriteset?: Spriteset_Map;
	private _interpreter?: Interpreter;
	private _messageWindow?: Window_Message;
	private readonly _registry?: SceneRegistry;

	constructor(
		graphics: Graphics,
		mapId: number,
		startX = 0,
		startY = 0,
		phaserScene?: unknown,
		registry?: SceneRegistry,
	) {
		super(phaserScene);
		this._graphics = graphics;
		this._mapId = mapId;
		this._startX = startX;
		this._startY = startY;
		this._registry = registry;
	}

	get spriteset(): Spriteset_Map {
		if (this._spriteset == null) {
			throw new Error("spriteset has not been created");
		}
		return this._spriteset;
	}

	override get sceneName(): string {
		return "Scene_Map";
	}

	start(): void {
		$game_map.setup(this._mapId);
		$game_player.moveto(this._startX, this._startY);
		$game_player.refresh();
		this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
		this._interpreter = new Interpreter();
		$game_system.mapInterpreter = this._interpreter;
		this._messageWindow = new Window_Message();
		if (this.phaserScene) {
			this._messageWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._graphics.update();
		$input.update();
		$game_map.update();
		$game_player.update();
		this._setupStartingEvent();
		this._interpreter?.update();
		this._spriteset?.update();

		this._handleTransfer();
		this._handleMenu();
		this._handleSceneCalls();
		this._messageWindow?.update();
	}

	private _handleSceneCalls(): void {
		if (this._registry == null) {
			return;
		}

		if (
			$game_temp?.menuCalling &&
			!(this._registry.$scene instanceof Scene_Menu)
		) {
			$game_temp.menuCalling = false;
			this._registry.$scene = new Scene_Menu(
				$input,
				this._registry,
				$game_party,
				$game_actors,
				this.phaserScene,
			);
		}

		if (
			$game_temp?.battleCalling &&
			!(this._registry.$scene instanceof Scene_Battle)
		) {
			$game_temp.battleCalling = false;
			$game_temp.mapBgm = $game_system.playingBgm;
			$game_system.sePlay(audioFile(GMUD_SYSTEM.battle_start_se));
			$game_system.bgmPlay(audioFile(GMUD_SYSTEM.battle_bgm));
			this._registry.$scene = new Scene_Battle(
				this._graphics,
				$input,
				this._registry,
				$game_temp.battleTroopId,
				this.phaserScene,
			);
		}

		if ($game_temp?.shopCalling) {
			const goods = [...$game_temp.shopGoods];
			$game_temp.shopCalling = false;
			void import("./shop/Scene_Shop").then((module) => {
				if (this._registry?.$scene === this) {
					this._registry.$scene = new module.Scene_Shop(
						$input,
						this._registry,
						$game_party,
						goods,
						this.phaserScene,
					);
				}
			});
		}

		if ($game_temp?.studyCalling) {
			const skillList = this._resolveStudySkillList(
				$game_temp.studyId,
				$game_temp.studyType,
			);
			$game_temp.studyCalling = false;
			void import("./Scene_Study").then((module) => {
				if (this._registry?.$scene === this) {
					this._registry.$scene = new module.Scene_Study(
						$input,
						this._registry,
						$game_actor,
						$game_party,
						skillList,
						this.phaserScene,
					);
				}
			});
		}

		if ($game_temp?.eventCalling) {
			const eventType = $game_temp.eventType;
			const eventId = $game_temp.eventId;
			const eventNumber = $game_temp.eventNumber;
			$game_temp.eventCalling = false;
			void import("./Scene_Event").then((module) => {
				if (this._registry?.$scene === this) {
					const coupleNetwork =
						eventId === module.COUPLE_EVENT_ID
							? createConfiguredCoupleNetwork() ?? undefined
							: undefined;
					this._registry.$scene = new module.Scene_Event({
						eventType,
						eventNumber,
						npcId: eventId,
						input: $input,
						registry: this._registry,
						actor: $game_actor,
						party: $game_party,
						coupleNetwork,
						phaserScene: this.phaserScene,
					});
				}
			});
		}
	}

	private _resolveStudySkillList(id: number, type: number): StudySkillTuple[] {
		if ($game_temp.studySkillList.length > 0) {
			return this._normalizeStudySkillList($game_temp.studySkillList);
		}
		if (type === 2) {
			return this._normalizeStudySkillList($game_actor.coupleKungfuList);
		}
		const source = type === 1
			? (gmudItemsJson as readonly (StudySourceData | null)[])[id]
			: (enemiesJson as readonly (StudySourceData | null)[])[id];
		return this._normalizeStudySkillList(source?.skill_list);
	}

	private _normalizeStudySkillList(value: unknown): StudySkillTuple[] {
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
			.filter((entry): entry is StudySkillTuple => entry != null);
	}

	dispose(): void {
		this._spriteset?.dispose();
		this._spriteset = undefined;
		this._interpreter = undefined;
		this._messageWindow?.dispose();
		this._messageWindow = undefined;
	}

	private _setupStartingEvent(): void {
		if (this._interpreter == null || this._interpreter.running()) {
			return;
		}
		for (const event of $game_map.events.values()) {
			if (event.starting) {
				if (event.trigger < 3) {
					event.clearStarting();
					event.lock();
				}
				this._interpreter.setup(event.list as EventCommand[], event.id);
				return;
			}
		}
	}

	private _handleTransfer(): void {
		if (!$game_temp.playerTransferring) {
			return;
		}
		$game_player.performTransfer();
		this._interpreter = new Interpreter();
		$game_system.mapInterpreter = this._interpreter;
		this._spriteset?.dispose();
		this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
	}

	private _handleMenu(): void {
		const interpreter = $game_system.mapInterpreter;
		if (
			$input.trigger("B") &&
			(interpreter == null || !interpreter.running()) &&
			!$game_system.menuDisabled
		) {
			$game_temp.menuCalling = true;
			$game_temp.menuBeep = true;
		}
	}
}
