import { Scene } from "../Scene";
import type { Input } from "../../rgss/Input";
import type { Game_Party } from "../../data/Game_Party";
import type { Game_Actors } from "../../data/Game_Actors";
import type { SceneRegistry } from "../scene-registry";
import { Window_MenuCommand } from "../../rgss/window/Window_MenuCommand";
import {
	$game_temp,
	$game_map,
	$game_player,
	$game_system,
	$game_party,
	$game_actors,
	$game_task,
} from "../../shell/globals";
import { Scene_Title } from "../Scene_Title";
import { Scene_Save } from "./Scene_Save";
import { Scene_Map } from "../Scene_Map";

export class Scene_Menu extends Scene {
	static readonly sceneName = "Scene_Menu";

	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _party: Game_Party;
	private readonly _actors: Game_Actors;
	private _commandWindow?: Window_MenuCommand;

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

	get commandWindow(): Window_MenuCommand {
		if (!this._commandWindow) {
			throw new Error("command window has not been created");
		}
		return this._commandWindow;
	}

	start(): void {
		this._commandWindow = new Window_MenuCommand(100, 60, 240, 256);
		if (this.phaserScene) {
			this._commandWindow.bindScene(this.phaserScene);
		}
	}

	update(): void {
		this._input.update();
		this._commandWindow?.update();

		if (this._input.trigger("B")) {
			$game_temp.menuCalling = false;
			this._registry.$scene = new Scene_Map(
				this._registry.graphics,
				$game_map.mapId,
				$game_player.x,
				$game_player.y,
				this.phaserScene,
				this._registry,
			);
			return;
		}

		if (this._input.trigger("C")) {
			this._processCommand();
		}
	}

	dispose(): void {
		this._commandWindow?.dispose();
		this._commandWindow = undefined;
	}

	private _processCommand(): void {
		if (!this._commandWindow) {
			return;
		}
		switch (this._commandWindow.index) {
			case 0:
				void import("./Scene_Item").then((module) => {
					this._registry.$scene = new module.Scene_Item(
						this._input,
						this._registry,
						this._party,
						this._actors,
						this.phaserScene,
					);
				});
				break;
			case 1:
				void import("./Scene_Skill").then((module) => {
					this._registry.$scene = new module.Scene_Skill(
						this._input,
						this._registry,
						this._party,
						this._actors,
						this.phaserScene,
					);
				});
				break;
			case 2:
				void import("./Scene_Item").then((module) => {
					this._registry.$scene = new module.Scene_Item(
						this._input,
						this._registry,
						this._party,
						this._actors,
						this.phaserScene,
					);
				});
				break;
			case 3:
				void import("./Scene_Status").then((module) => {
					this._registry.$scene = new module.Scene_Status(
						this._input,
						this._registry,
						this._party,
						this._actors,
						this.phaserScene,
						$game_task,
					);
				});
				break;
			case 4:
				this._registry.$scene = new Scene_Save(
					this._input,
					this._registry,
					this._party,
					this._actors,
					this.phaserScene,
				);
				break;
			case 5:
				// 退出:回到标题
				this._registry.$scene = new Scene_Title(
					this._input,
					$game_system,
					this._registry,
					$game_party,
					$game_actors,
					this.phaserScene,
				);
				break;
			case 6:
				void import("../Scene_Practice").then((module) => {
					this._registry.$scene = new module.Scene_Practice(
						this._input,
						this._registry,
						this._party,
						this._actors,
						this.phaserScene,
					);
				});
				break;
		}
	}
}
