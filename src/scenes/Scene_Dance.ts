import { Scene } from "./Scene";
import type { Game_Actor } from "../data/Game_Actor";
import type { Graphics } from "../rgss/Graphics";
import type { Input } from "../rgss/Input";
import { WindowBase } from "../rgss/window/WindowBase";
import { WindowHelp } from "../rgss/window/WindowHelp";
import type { SceneRegistry } from "./scene-registry";
import { Scene_Map } from "./Scene_Map";
import gmudTextJson from "../../public/data/GmudText.json";
import { $game_actor, $game_map, $game_player } from "../shell/globals";

interface GmudGameTextData {
	game_score?: unknown;
}

const GMUD_TEXT = gmudTextJson as GmudGameTextData;

function gameScoreLabel(index: number, fallback: string): string {
	const value = GMUD_TEXT.game_score;
	return Array.isArray(value) ? String(value[index] ?? fallback) : fallback;
}

export class Scene_Dance extends Scene {
	static readonly sceneName = "Scene_Dance";

	private readonly _graphics: Graphics;
	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _actor: Game_Actor;
	private readonly _rng: () => number;
	private _scoreWindow?: WindowHelp;
	private _mainWindow?: WindowBase;
	private _score = 0;
	private _count = 0;
	private _dir = 0;
	private _lastDir = 0;

	constructor(
		graphics: Graphics,
		input: Input,
		registry: SceneRegistry,
		actor: Game_Actor = $game_actor,
		phaserScene?: unknown,
		rng: () => number = () => Math.random(),
	) {
		super(phaserScene);
		this._graphics = graphics;
		this._input = input;
		this._registry = registry;
		this._actor = actor;
		this._rng = rng;
	}

	get score(): number {
		return this._score;
	}

	get currentDirection(): number {
		return this._dir;
	}

	start(): void {
		this._scoreWindow = new WindowHelp(0, 0, 640, 64);
		this._mainWindow = new WindowBase(0, 64, 640, 416);
		if (this.phaserScene) {
			this._scoreWindow.bindScene(this.phaserScene);
			this._mainWindow.bindScene(this.phaserScene);
		}
		this._makeNewDir();
		this._refresh();
	}

	update(): void {
		this._graphics.update();
		this._input.update();
		if (this._input.trigger("B")) {
			this._returnToMap();
			return;
		}
		const inputDir = this._inputDirection();
		if (inputDir > 0 && this._count > 4) {
			if (inputDir === this._dir) {
				this._score += 3;
				this._actor.dance = Math.max(this._actor.dance, this._score);
				this._lastDir = this._dir;
				this._makeNewDir();
			} else {
				this._returnToMap();
				return;
			}
		} else if (this._count > 0) {
			this._count -= 1;
		} else {
			this._makeNewDir();
		}
		this._refresh();
	}

	dispose(): void {
		this._scoreWindow?.dispose();
		this._scoreWindow = undefined;
		this._mainWindow?.dispose();
		this._mainWindow = undefined;
	}

	private _inputDirection(): number {
		if (this._input.trigger("UP") || this._input.repeat("UP")) return 1;
		if (this._input.trigger("LEFT") || this._input.repeat("LEFT")) return 2;
		if (this._input.trigger("DOWN") || this._input.repeat("DOWN")) return 3;
		if (this._input.trigger("RIGHT") || this._input.repeat("RIGHT")) return 4;
		return 0;
	}

	private _makeNewDir(): void {
		let next = this._dir;
		let attempts = 0;
		while (next === this._dir && attempts < 8) {
			next = this._randomInt(4) + 1;
			attempts += 1;
		}
		if (next === this._dir) {
			next = (this._dir % 4) + 1;
		}
		this._dir = next;
		this._count = 40;
	}

	private _refresh(): void {
		this._scoreWindow?.set_text(
			`${gameScoreLabel(0, "SCORE:")}${this._score.toString().padStart(5, "0")}`,
			`${gameScoreLabel(1, " TOP :")}${this._actor.dance.toString().padStart(5, "0")}`,
		);
		if (!this._mainWindow) {
			return;
		}
		this._mainWindow.refresh();
		this._mainWindow.contents.draw_text(0, 24, 608, 32, "跳舞毯", { align: "center" });
		this._mainWindow.contents.draw_text(0, 88, 608, 32, `当前方向：${this._directionName(this._dir)}`, { align: "center" });
		this._mainWindow.contents.draw_text(0, 136, 608, 32, "按对应方向键得分，按错或 Esc 退出", { align: "center" });
		if (this._lastDir > 0) {
			this._mainWindow.contents.draw_text(0, 184, 608, 32, `上一步：${this._directionName(this._lastDir)}`, { align: "center" });
		}
		this._mainWindow.draw_text(0, 232, 608, 32, "↑    ←    ↓    →", { align: "center" });
	}

	private _directionName(direction: number): string {
		switch (direction) {
			case 1:
				return "上";
			case 2:
				return "左";
			case 3:
				return "下";
			case 4:
				return "右";
			default:
				return "-";
		}
	}

	private _randomInt(maxExclusive: number): number {
		return Math.floor(this._rng() * Math.max(1, maxExclusive));
	}

	private _returnToMap(): void {
		this._registry.$scene = new Scene_Map(
			this._graphics,
			$game_map?.mapId || 1,
			$game_player?.x ?? 0,
			$game_player?.y ?? 0,
			this.phaserScene,
			this._registry,
		);
	}
}
