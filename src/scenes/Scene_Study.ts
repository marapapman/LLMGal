import type { Game_Actor } from "../data/Game_Actor";
import type { Game_Party } from "../data/Game_Party";
import { RPG_Kungfu, type RPG_KungfuData } from "../data/rpg/RPG_Kungfu";
import type { Input } from "../rgss/Input";
import { WindowCommand } from "../rgss/window/WindowCommand";
import { WindowHelp } from "../rgss/window/WindowHelp";
import { Window_StudyProgress } from "../rgss/window/Window_StudyProgress";
import { $game_map, $game_player } from "../shell/globals";
import { Spriteset_Map } from "../systems/Spriteset_Map";
import { studyKungfuStep, type StudyFailureReason } from "../systems/study";
import { Scene } from "./Scene";
import { Scene_Map } from "./Scene_Map";
import type { SceneRegistry } from "./scene-registry";
import kungfuJson from "../../public/data/GmudKungfu.json";

export interface StudySkillEntry {
	kungfuId: number;
	maxLevel: number;
}

export type StudySkillSource = StudySkillEntry | readonly [number, number];

export interface SceneStudyOptions {
	rng?: () => number;
	kungfus?: readonly (RPG_KungfuData | null)[];
}

export class Scene_Study extends Scene {
	static readonly sceneName = "Scene_Study";

	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _actor: Game_Actor;
	private readonly _party: Game_Party;
	private readonly _skillList: StudySkillEntry[];
	private readonly _rng?: () => number;
	private readonly _kungfus: readonly (RPG_KungfuData | null)[];
	private _skillWindow?: WindowCommand;
	private _helpWindow?: WindowHelp;
	private _confirmWindow?: WindowCommand;
	private _progressWindow?: Window_StudyProgress;
	private _spriteset?: Spriteset_Map;

	constructor(
		input: Input,
		registry: SceneRegistry,
		actor: Game_Actor,
		party: Game_Party,
		skillList: readonly StudySkillSource[],
		phaserScene?: unknown,
		options: SceneStudyOptions = {},
	) {
		super(phaserScene);
		this._input = input;
		this._registry = registry;
		this._actor = actor;
		this._party = party;
		this._skillList = skillList.map((entry) => this._normalizeEntry(entry));
		this._rng = options.rng;
		this._kungfus = options.kungfus ?? (kungfuJson as (RPG_KungfuData | null)[]);
	}

	get skillWindow(): WindowCommand {
		if (!this._skillWindow) {
			throw new Error("skill window has not been created");
		}
		return this._skillWindow;
	}

	get helpWindow(): WindowHelp {
		if (!this._helpWindow) {
			throw new Error("help window has not been created");
		}
		return this._helpWindow;
	}

	get confirmWindow(): WindowCommand {
		if (!this._confirmWindow) {
			throw new Error("confirm window has not been created");
		}
		return this._confirmWindow;
	}

	get progressWindow(): Window_StudyProgress {
		if (!this._progressWindow) {
			throw new Error("progress window has not been created");
		}
		return this._progressWindow;
	}

	get spriteset(): Spriteset_Map {
		if (!this._spriteset) {
			throw new Error("spriteset has not been created");
		}
		return this._spriteset;
	}

	get selectedStudyEntry(): StudySkillEntry | null {
		const index = this._skillWindow?.index ?? -1;
		return index >= 0 ? this._skillList[index] ?? null : null;
	}

	start(): void {
		this._registry.graphics.frame_rate = 40;
		this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
		this._helpWindow = new WindowHelp(0, 0, 640, 64);
		this._confirmWindow = new WindowCommand(200, 416, 240, 64, [
			"继续",
			"取消",
		]);
		this._confirmWindow.visible = false;
		this._confirmWindow.active = false;
		this._progressWindow = new Window_StudyProgress(160, 10, 352, 64);
		this._skillWindow = new WindowCommand(
			0,
			64,
			360,
			416,
			this._skillList.map((entry) => this._commandName(entry)),
			() => this._refreshHelp(),
		);
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._confirmWindow.bindScene(this.phaserScene);
			this._progressWindow.bindScene(this.phaserScene);
			this._skillWindow.bindScene(this.phaserScene);
		}
		this._refreshHelp();
	}

	update(): void {
		this._input.update();
		this._helpWindow?.update();
		this._confirmWindow?.update();
		this._progressWindow?.update();
		this._skillWindow?.update();

		if (this._confirmWindow?.active) {
			this._updateConfirm();
			this._spriteset?.update();
			return;
		}
		if (this._input.trigger("B")) {
			this._returnToMap();
			this._spriteset?.update();
			return;
		}
		if (this._input.trigger("C")) {
			this._studySelected();
		}
		this._spriteset?.update();
	}

	dispose(): void {
		this._registry.graphics.frame_rate = 40;
		this._spriteset?.dispose();
		this._spriteset = undefined;
		this._helpWindow?.dispose();
		this._helpWindow = undefined;
		this._confirmWindow?.dispose();
		this._confirmWindow = undefined;
		this._progressWindow?.dispose();
		this._progressWindow = undefined;
		this._skillWindow?.dispose();
		this._skillWindow = undefined;
	}

	private _normalizeEntry(entry: StudySkillSource): StudySkillEntry {
		const kungfuId = "kungfuId" in entry ? entry.kungfuId : entry[0];
		const maxLevel = "maxLevel" in entry ? entry.maxLevel : entry[1];
		return {
			kungfuId: Math.max(0, Math.floor(Number(kungfuId) || 0)),
			maxLevel: Math.max(0, Math.floor(Number(maxLevel) || 0)),
		};
	}

	private _commandName(entry: StudySkillEntry): string {
		return `${this._kungfuName(entry.kungfuId)} x${entry.maxLevel}`;
	}

	private _kungfuName(kungfuId: number): string {
		const data = this._kungfus[kungfuId] ?? undefined;
		return new RPG_Kungfu(data ?? { id: kungfuId }).name || `武功 ${kungfuId}`;
	}

	private _refreshHelp(): void {
		const entry = this.selectedStudyEntry;
		if (!entry) {
			this._helpWindow?.set_text("没有可请教的武功");
			return;
		}
		const level = this._actor.getKungfuLevel(entry.kungfuId);
		const progress =
			this._actor.kungfuList.find((item) => item.id === entry.kungfuId)?.points ??
			0;
		this._helpWindow?.set_text(
			`请教 ${this._kungfuName(entry.kungfuId)}`,
			`当前等级:${level}  进度:${progress}/${(level + 1) ** 2}`,
		);
	}

	private _studySelected(): void {
		const entry = this.selectedStudyEntry;
		if (!entry) {
			this._helpWindow?.set_text("没有可请教的武功");
			return;
		}
		const result = studyKungfuStep(
			this._actor,
			this._party,
			entry.kungfuId,
			entry.maxLevel,
			{ rng: this._rng },
		);
		const name = this._kungfuName(entry.kungfuId);
		if (!result.ok) {
			if (this._progressWindow) {
				this._progressWindow.visible = false;
			}
			this._registry.graphics.frame_rate = 40;
			this._helpWindow?.set_text(
				this._failureText(result.reason),
				`${name}  等级:${result.level}`,
			);
			return;
		}
		this._progressWindow?.setProgress(result.points, result.required, result.level);
		if (this._progressWindow) {
			this._progressWindow.visible = !result.leveledUp;
		}
		this._registry.graphics.frame_rate = result.leveledUp ? 40 : 120;
		this._helpWindow?.set_text(
			result.leveledUp ? `${name} 进步了` : `学习了 ${name}`,
			`等级:${result.level}  进度:${result.points}/${result.required}  潜能:${this._actor.pot}`,
		);
		if (result.leveledUp) {
			this._openConfirm();
		}
	}

	private _updateConfirm(): void {
		if (this._input.trigger("B")) {
			this._closeConfirm();
			this._refreshHelp();
			return;
		}
		if (!this._input.trigger("C")) {
			return;
		}
		if (this._confirmWindow?.index === 0) {
			this._closeConfirm();
			this._studySelected();
		} else {
			this._closeConfirm();
			this._refreshHelp();
		}
	}

	private _openConfirm(): void {
		if (!this._confirmWindow) {
			return;
		}
		this._registry.graphics.frame_rate = 40;
		this._confirmWindow.index = 0;
		this._confirmWindow.visible = true;
		this._confirmWindow.active = true;
		if (this._skillWindow) {
			this._skillWindow.active = false;
		}
		this._helpWindow?.set_text("你的功夫进步了", "是否继续学习？");
	}

	private _closeConfirm(): void {
		this._registry.graphics.frame_rate = 40;
		if (this._confirmWindow) {
			this._confirmWindow.visible = false;
			this._confirmWindow.active = false;
			this._confirmWindow.index = 0;
		}
		if (this._skillWindow) {
			this._skillWindow.active = true;
		}
	}

	private _failureText(reason: StudyFailureReason | undefined): string {
		switch (reason) {
			case "level-limit":
				return "已经无法继续请教";
			case "exp-insufficient":
				return "经验不足";
			case "kungfu-list-full":
				return "武功列表已满";
			case "no-pot":
				return "潜能不足";
			case "no-gold":
				return "金钱不足";
			default:
				return "无法请教";
		}
	}

	private _returnToMap(): void {
		this._registry.graphics.frame_rate = 40;
		this._registry.$scene = new Scene_Map(
			this._registry.graphics,
			$game_map.mapId,
			$game_player.x,
			$game_player.y,
			this.phaserScene,
			this._registry,
		);
	}
}
