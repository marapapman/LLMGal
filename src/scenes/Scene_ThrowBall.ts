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

export class Scene_ThrowBall extends Scene {
	static readonly sceneName = "Scene_ThrowBall";

	private readonly _graphics: Graphics;
	private readonly _input: Input;
	private readonly _registry: SceneRegistry;
	private readonly _actor: Game_Actor;
	private readonly _rng: () => number;
	private _scoreWindow?: WindowHelp;
	private _mainWindow?: WindowBase;
	private _score = 0;
	private _step = 1;
	private _dir = 1;
	private _fail = 0;
	private _ball1X = 119;
	private _ball2X = 155;
	private _ball2Y = 215;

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

	get step(): number {
		return this._step;
	}

	get ballX(): number {
		return this._ball1X;
	}

	start(): void {
		this._scoreWindow = new WindowHelp(0, 0, 640, 64);
		this._mainWindow = new WindowBase(0, 64, 640, 416);
		if (this.phaserScene) {
			this._scoreWindow.bindScene(this.phaserScene);
			this._mainWindow.bindScene(this.phaserScene);
		}
		this._refresh();
	}

	update(): void {
		this._graphics.update();
		this._input.update();
		if (this._input.trigger("B")) {
			this._returnToMap();
			return;
		}
		if (this._input.trigger("C")) {
			this._handleConfirm();
		}
		this._updateBall();
		this._actor.ball = Math.max(this._actor.ball, this._score);
		this._refresh();
	}

	dispose(): void {
		this._scoreWindow?.dispose();
		this._scoreWindow = undefined;
		this._mainWindow?.dispose();
		this._mainWindow = undefined;
	}

	private _handleConfirm(): void {
		if (this._step === 1) {
			this._step = 2;
			return;
		}
		if (this._step !== 2) {
			return;
		}
		if (this._ball1X > 110 && this._ball1X < 128) {
			this._step = 3;
			this._score += 10;
			return;
		}
		this._fail += 1;
		this._resetBall();
		if (this._fail >= 7) {
			this._returnToMap();
		}
	}

	private _updateBall(): void {
		switch (this._step) {
			case 1:
				this._ball1X = 119;
				this._ball2X = 155;
				this._ball2Y = 215;
				return;
			case 2:
				if (this._dir === 1) {
					this._ball1X += this._randomInt(4) + 1;
					if (this._ball1X >= 186) {
						this._dir = 2;
					}
				} else {
					this._ball1X -= this._randomInt(4) + 1;
					if (this._ball1X <= 52) {
						this._dir = 1;
					}
				}
				return;
			case 3:
				this._ball2X = Math.min(379, this._ball2X + 2);
				this._ball2Y = this._ball2X >= 379 ? this._ball2Y + 2 : this._parabolaY();
				if (this._ball2Y >= 290) {
					this._resetBall();
				}
				return;
			default:
				this._step = 1;
				return;
		}
	}

	private _resetBall(): void {
		this._step = 1;
		this._ball1X = 119;
		this._ball2X = 155;
		this._ball2Y = 215;
	}

	private _parabolaY(): number {
		const delta = 379 - this._ball2X;
		return Math.floor(delta * delta * 0.004162330905 + 105);
	}

	private _refresh(): void {
		this._scoreWindow?.set_text(
			`${gameScoreLabel(0, "SCORE:")}${this._score.toString().padStart(5, "0")}`,
			`${gameScoreLabel(1, " TOP :")}${this._actor.ball.toString().padStart(5, "0")}`,
		);
		if (!this._mainWindow) {
			return;
		}
		this._mainWindow.refresh();
		this._mainWindow.contents.draw_text(0, 24, 608, 32, "投铅球", { align: "center" });
		this._mainWindow.contents.draw_text(0, 72, 608, 32, this._stepText(), { align: "center" });
		this._mainWindow.contents.draw_text(0, 120, 608, 32, `瞄准球位置：${this._ball1X}`, { align: "center" });
		this._mainWindow.contents.draw_text(0, 168, 608, 32, `失败：${this._fail}/7`, { align: "center" });
		this._mainWindow.draw_text(0, 232, 608, 32, "Enter 开始/投球，Esc 退出", { align: "center" });
	}

	private _stepText(): string {
		switch (this._step) {
			case 1:
				return "准备投球";
			case 2:
				return "瞄准篮筐中心";
			case 3:
				return "命中！";
			default:
				return "准备投球";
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
