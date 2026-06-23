import type { Game_Actor } from "../data/Game_Actor";
import type { Game_Actors } from "../data/Game_Actors";
import type { Game_Party } from "../data/Game_Party";
import { RPG_Kungfu, type RPG_KungfuData } from "../data/rpg/RPG_Kungfu";
import type { AudioFile } from "../data/Game_System";
import type { Input } from "../rgss/Input";
import { WindowCommand } from "../rgss/window/WindowCommand";
import { WindowHelp } from "../rgss/window/WindowHelp";
import { Window_StudyProgress } from "../rgss/window/Window_StudyProgress";
import { $game_map, $game_system } from "../shell/globals";
import { practiceKungfuStep, practiceList, type PracticeFailureReason } from "../systems/practice";
import { Spriteset_Map } from "../systems/Spriteset_Map";
import { Scene } from "./Scene";
import { Scene_Menu } from "./menu/Scene_Menu";
import type { SceneRegistry } from "./scene-registry";
import kungfuJson from "../../public/data/GmudKungfu.json";
import gmudSystemJson from "../../public/data/GmudSystem.json";
import gmudTextJson from "../../public/data/GmudText.json";

interface GmudSystemData {
	cancel_se?: AudioFile;
	decision_se?: AudioFile;
	buzzer_se?: AudioFile;
}

interface GmudTextData {
	pra_hurt?: string;
	pra_no_weapon?: string;
	pra_no_base?: string;
	no_pra?: string;
	learn_no_exp?: string;
	pra_no_fp?: string;
	sk_lv_up?: string;
}

type PracticePhase = "command" | "practice";

const GMUD_SYSTEM = gmudSystemJson as GmudSystemData;
const GMUD_TEXT = gmudTextJson as GmudTextData;

export class Scene_Practice extends Scene {
	static readonly sceneName = "Scene_Practice";

	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _party: Game_Party;
	private readonly _actors: Game_Actors;
	private readonly _actor: Game_Actor;
	private readonly _kungfus: readonly (RPG_KungfuData | null)[];
	private _practiceList: number[] = [];
	private _phase: PracticePhase = "command";
	private _skillWindow?: WindowCommand;
	private _helpWindow?: WindowHelp;
	private _progressWindow?: Window_StudyProgress;
	private _spriteset?: Spriteset_Map;

	constructor(
		input: Input,
		registry: SceneRegistry,
		party: Game_Party,
		actors: Game_Actors,
		phaserScene?: unknown,
		kungfus: readonly (RPG_KungfuData | null)[] = kungfuJson as (RPG_KungfuData | null)[],
	) {
		super(phaserScene);
		this._input = input;
		this._registry = registry;
		this._party = party;
		this._actors = actors;
		this._actor = this._party.actors[0] ?? this._defaultActor();
		this._kungfus = kungfus;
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

	get progressWindow(): Window_StudyProgress {
		if (!this._progressWindow) {
			throw new Error("progress window has not been created");
		}
		return this._progressWindow;
	}

	get phase(): PracticePhase {
		return this._phase;
	}

	get selectedKungfuId(): number | null {
		const index = this._skillWindow?.index ?? -1;
		return index >= 0 ? this._practiceList[index] ?? null : null;
	}

	start(): void {
		this._registry.graphics.frame_rate = 40;
		this._practiceList = practiceList(this._actor);
		this._spriteset = new Spriteset_Map(this.phaserScene, $game_map);
		this._helpWindow = new WindowHelp(80, 304, 480, 160);
		this._helpWindow.visible = false;
		this._progressWindow = new Window_StudyProgress(160, 10, 352, 64);
		const commands = this._practiceList.length > 0
			? this._practiceList.map((id) => this._commandName(id))
			: ["没有可练功夫"];
		this._skillWindow = new WindowCommand(380, 74, 240, commands.length * 32 + 32, commands);
		if (this._practiceList.length === 0) {
			this._skillWindow.index = -1;
		}
		if (this.phaserScene) {
			this._helpWindow.bindScene(this.phaserScene);
			this._progressWindow.bindScene(this.phaserScene);
			this._skillWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._input.update();
		this._helpWindow?.update();
		this._progressWindow?.update();
		this._skillWindow?.update();

		if (this._phase === "practice") {
			this._updatePractice();
		} else {
			this._updateCommand();
		}
		this._spriteset?.update();
	}

	dispose(): void {
		this._registry.graphics.frame_rate = 40;
		this._spriteset?.dispose();
		this._spriteset = undefined;
		this._skillWindow?.dispose();
		this._skillWindow = undefined;
		this._helpWindow?.dispose();
		this._helpWindow = undefined;
		this._progressWindow?.dispose();
		this._progressWindow = undefined;
	}

	private _updateCommand(): void {
		if (this._input.trigger("B")) {
			this._playSe(GMUD_SYSTEM.cancel_se);
			this._returnToMenu();
			return;
		}
		if (!this._input.trigger("C")) {
			return;
		}
		const kungfuId = this.selectedKungfuId;
		if (kungfuId == null) {
			this._playSe(GMUD_SYSTEM.buzzer_se);
			this._showText("没有可练功夫");
			return;
		}
		const result = practiceKungfuStep(this._actor, kungfuId);
		if (!result.ok) {
			this._playSe(GMUD_SYSTEM.buzzer_se);
			this._showText(this._failureText(result.reason));
			return;
		}
		this._playSe(GMUD_SYSTEM.decision_se);
		this._phase = "practice";
		this._registry.graphics.frame_rate = 120;
		if (this._skillWindow) {
			this._skillWindow.active = false;
			this._skillWindow.visible = false;
		}
		this._setProgress(result.points, result.required, result.level);
		if (result.leveledUp) {
			this._showText(GMUD_TEXT.sk_lv_up ?? "你的功夫进步了！");
		} else if (this._helpWindow) {
			this._helpWindow.visible = false;
		}
	}

	private _updatePractice(): void {
		if (this._input.trigger("B")) {
			this._playSe(GMUD_SYSTEM.cancel_se);
			this._returnToCommand();
			return;
		}
		const kungfuId = this.selectedKungfuId;
		if (kungfuId == null) {
			this._returnToCommand();
			return;
		}
		const result = practiceKungfuStep(this._actor, kungfuId);
		if (!result.ok) {
			this._playSe(GMUD_SYSTEM.buzzer_se);
			this._showText(this._failureText(result.reason));
			this._returnToCommand(true);
			return;
		}
		this._setProgress(result.points, result.required, result.level);
		if (result.leveledUp) {
			this._showText(GMUD_TEXT.sk_lv_up ?? "你的功夫进步了！");
		}
	}

	private _returnToCommand(keepHelpVisible = false): void {
		this._registry.graphics.frame_rate = 40;
		this._phase = "command";
		if (this._skillWindow) {
			this._skillWindow.visible = true;
			this._skillWindow.active = true;
		}
		if (this._progressWindow) {
			this._progressWindow.visible = false;
		}
		if (this._helpWindow && !keepHelpVisible) {
			this._helpWindow.visible = false;
		}
	}

	private _returnToMenu(): void {
		this._registry.graphics.frame_rate = 40;
		this._registry.$scene = new Scene_Menu(
			this._input,
			this._registry,
			this._party,
			this._actors,
			this.phaserScene,
		);
	}

	private _setProgress(points: number, required: number, level: number): void {
		if (!this._progressWindow) {
			return;
		}
		this._progressWindow.visible = true;
		this._progressWindow.setProgress(points, required, level);
	}

	private _showText(text: string): void {
		if (!this._helpWindow) {
			return;
		}
		this._helpWindow.set_text(text);
		this._helpWindow.visible = true;
	}

	private _failureText(reason: PracticeFailureReason | undefined): string {
		switch (reason) {
			case "injured":
				return GMUD_TEXT.pra_hurt ?? "你受伤了，还是先治疗要紧！";
			case "weapon-mismatch":
				return GMUD_TEXT.pra_no_weapon ?? "趁手的兵器都没有一把，瞎比划什么？";
			case "no-basic":
				return GMUD_TEXT.pra_no_base ?? "想一步登天，可是你基本功夫还没学会呢。";
			case "level-limit":
				return GMUD_TEXT.no_pra ?? "你的功夫很难再有所提高了，还是向师傅请教一下吧";
			case "exp-insufficient":
				return GMUD_TEXT.learn_no_exp ?? "你的武学经验不足,无法领会更深的功夫！";
			case "fp-insufficient":
				return GMUD_TEXT.pra_no_fp ?? "你的内力修为不足，要勤修内功！";
			case "no-entry":
			case undefined:
				return "没有可练功夫";
		}
	}

	private _commandName(kungfuId: number): string {
		const data = this._kungfus[kungfuId] ?? { id: kungfuId };
		const kungfu = new RPG_Kungfu(data);
		return kungfu.name || `武功 ${kungfuId}`;
	}

	private _defaultActor(): Game_Actor {
		const actor = this._actors.get(1);
		if (!actor) {
			throw new Error("no default actor available");
		}
		return actor;
	}

	private _playSe(se: AudioFile | undefined): void {
		if (se != null) {
			$game_system.sePlay(se);
		}
	}
}
