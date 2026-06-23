import { Bitmap, isRealPhaserScene } from "../Bitmap";
import type { Sprite } from "../Sprite";

const BACKGROUND_CENTER = "#000000";
const BACKGROUND_EDGE = "#1a1a1a";
const BACKGROUND_CORNER = "#333333";
const BORDER_COLOR = "#FFFFFF";
const CURSOR_FILL = "#FFFFFF";

interface PhaserContainer {
	add: (child: unknown) => void;
	removeAll: (destroy?: boolean) => void;
	destroy: () => void;
	setVisible: (value: boolean) => unknown;
	setDepth: (value: number) => unknown;
}

interface PhaserGraphics {
	fillStyle: (color: number, alpha?: number) => unknown;
	fillRect: (x: number, y: number, width: number, height: number) => unknown;
	clear: () => unknown;
	destroy: () => void;
}

interface PhaserText {
	destroy: () => void;
}

function phaserTextContextReady(scene: unknown): boolean {
	if (scene === null || typeof scene !== "object") {
		return false;
	}
	const sys = (scene as { sys?: unknown }).sys;
	if (sys === null || typeof sys !== "object") {
		return true;
	}
	const game = (sys as { game?: unknown }).game;
	if (game === null || typeof game !== "object") {
		return true;
	}
	const renderer = (game as { renderer?: unknown }).renderer;
	if (renderer === null || typeof renderer !== "object") {
		return true;
	}
	if (!("context" in renderer)) {
		return true;
	}
	return (renderer as { context?: unknown }).context != null;
}

function parseHexColor(color: string): number {
	const normalized = color.startsWith("#") ? color.slice(1) : color;
	if (normalized.length === 3) {
		const r = parseInt(normalized[0] + normalized[0], 16);
		const g = parseInt(normalized[1] + normalized[1], 16);
		const b = parseInt(normalized[2] + normalized[2], 16);
		return (r << 16) | (g << 8) | b;
	}
	if (normalized.length === 6) {
		return parseInt(normalized, 16);
	}
	return 0;
}

export class WindowBase {
	active = true;
	private _visible = true;
	private _z = 100;
	x: number;
	y: number;
	width: number;
	height: number;
	contents: Bitmap;
	cursor_rect = { x: 0, y: 0, width: 0, height: 0 };
	private _disposed = false;
	private _sprites: Sprite[] = [];
	private _scene?: unknown;
	private _container?: PhaserContainer;
	private _graphics?: PhaserGraphics;
	private _textObjects: PhaserText[] = [];
	private _textSyncPending = false;

	get visible(): boolean {
		return this._visible;
	}

	set visible(value: boolean) {
		this._visible = value;
		this._container?.setVisible(value);
	}

	get z(): number {
		return this._z;
	}

	set z(value: number) {
		this._z = value;
		this._container?.setDepth(value);
	}

	constructor(x: number, y: number, width: number, height: number) {
		this.x = x;
		this.y = y;
		this.width = width;
		this.height = height;
		this.contents = new Bitmap(
			Math.max(1, width - 32),
			Math.max(1, height - 32),
		);
	}

	get disposed(): boolean {
		return this._disposed;
	}

	bindScene(scene: unknown): void {
		if (!isRealPhaserScene(scene) || this._container) return;
		this._scene = scene;
		this._container = (
			scene as { add: { container: (x: number, y: number) => PhaserContainer } }
		).add.container(this.x, this.y);
		this._graphics = (
			scene as { add: { graphics: () => PhaserGraphics } }
		).add.graphics();
		this._container.add(this._graphics);
		this._container.setVisible(this._visible);
		this._container.setDepth(this._z);
		this.refresh();
	}

	dispose(): void {
		this._disposed = true;
		this.contents.dispose();
		this._sprites.forEach((sprite) => sprite.dispose());
		this._sprites = [];
		this._textObjects.forEach((text) => text.destroy());
		this._textObjects = [];
		this._graphics?.destroy();
		this._graphics = undefined;
		this._container?.destroy();
		this._container = undefined;
		this._scene = undefined;
	}

	update(): void {
		this._syncPhaserBackground();
		if (this._textSyncPending) {
			this._syncPhaserText();
		}
	}

	refresh(): void {
		this.contents.clear();
		this.draw_background();
		this.draw_border();
		this._syncPhaserBackground();
		this._syncPhaserText();
	}

	private _syncPhaserBackground(): void {
		if (!this._graphics) return;
		this._graphics.clear();

		// Solid background.
		this._graphics.fillStyle(parseHexColor(BACKGROUND_CENTER), 0.9);
		this._graphics.fillRect(0, 0, this.width, this.height);

		// Border.
		this._graphics.fillStyle(parseHexColor(BORDER_COLOR), 1);
		this._graphics.fillRect(0, 0, this.width, 2);
		this._graphics.fillRect(0, this.height - 2, this.width, 2);
		this._graphics.fillRect(0, 0, 2, this.height);
		this._graphics.fillRect(this.width - 2, 0, 2, this.height);

		// Cursor rect.
		if (this.cursor_rect.width > 0 && this.cursor_rect.height > 0) {
			this._graphics.fillStyle(parseHexColor(CURSOR_FILL), 0.5);
			this._graphics.fillRect(
				this.cursor_rect.x + 16,
				this.cursor_rect.y + 16,
				this.cursor_rect.width,
				this.cursor_rect.height,
			);
		}
	}

	protected _syncPhaserText(): void {
		if (!this._container || !this._scene) return;
		if (!phaserTextContextReady(this._scene)) {
			this._textSyncPending = true;
			return;
		}
		this._textObjects.forEach((text) => text.destroy());
		this._textObjects = [];
		try {
			for (const op of this.contents.textOps) {
				const text = (
					this._scene as {
						add: {
							text: (
								x: number,
								y: number,
								content: string,
								style?: unknown,
							) => PhaserText;
						};
					}
				).add.text(op.x + 16, op.y + 16, op.text, {
					fontFamily: "Arial",
					fontSize: "24px",
					color: "#FFFFFF",
				});
				this._textObjects.push(text);
				this._container.add(text);
			}
			this._textSyncPending = false;
		} catch {
			this._textSyncPending = true;
		}
	}

	protected draw_background(): void {
		// 9-slice background simulation using fill_rect.
		const w = this.contents.width;
		const h = this.contents.height;
		const corner = 16;
		const edge = 8;

		// Center
		this.contents.fill_rect(
			corner,
			corner,
			Math.max(0, w - corner * 2),
			Math.max(0, h - corner * 2),
			BACKGROUND_CENTER,
		);
		// Top edge
		this.contents.fill_rect(
			corner,
			0,
			Math.max(0, w - corner * 2),
			edge,
			BACKGROUND_EDGE,
		);
		// Bottom edge
		this.contents.fill_rect(
			corner,
			Math.max(0, h - edge),
			Math.max(0, w - corner * 2),
			edge,
			BACKGROUND_EDGE,
		);
		// Left edge
		this.contents.fill_rect(
			0,
			corner,
			edge,
			Math.max(0, h - corner * 2),
			BACKGROUND_EDGE,
		);
		// Right edge
		this.contents.fill_rect(
			Math.max(0, w - edge),
			corner,
			edge,
			Math.max(0, h - corner * 2),
			BACKGROUND_EDGE,
		);
		// Corners
		this.contents.fill_rect(0, 0, corner, corner, BACKGROUND_CORNER);
		this.contents.fill_rect(
			Math.max(0, w - corner),
			0,
			corner,
			corner,
			BACKGROUND_CORNER,
		);
		this.contents.fill_rect(
			0,
			Math.max(0, h - corner),
			corner,
			corner,
			BACKGROUND_CORNER,
		);
		this.contents.fill_rect(
			Math.max(0, w - corner),
			Math.max(0, h - corner),
			corner,
			corner,
			BACKGROUND_CORNER,
		);
	}

	protected draw_border(): void {
		const w = this.contents.width;
		const h = this.contents.height;
		const border = 2;
		// Top
		this.contents.fill_rect(0, 0, w, border, BORDER_COLOR);
		// Bottom
		this.contents.fill_rect(
			0,
			Math.max(0, h - border),
			w,
			border,
			BORDER_COLOR,
		);
		// Left
		this.contents.fill_rect(0, 0, border, h, BORDER_COLOR);
		// Right
		this.contents.fill_rect(
			Math.max(0, w - border),
			0,
			border,
			h,
			BORDER_COLOR,
		);
	}

	draw_cursor_rect(x: number, y: number, width: number, height: number): void {
		this.contents.fill_rect(x, y, width, height, CURSOR_FILL);
	}

	draw_text(
		x: number,
		y: number,
		width: number,
		height: number,
		text: string,
		options?: Record<string, unknown>,
	): void {
		this.contents.draw_text(x, y, width, height, text, options);
		this._syncPhaserText();
	}

	draw_icon(_x: number, _y: number, _icon_index: number): void {
		// Draw icon from iconset.
	}

	draw_actor_name(
		_actor: { name: string },
		_x: number,
		_y: number,
		_width?: number,
	): void {
		// Draw actor name.
	}

	draw_actor_class(
		_actor: { className: string },
		_x: number,
		_y: number,
		_width?: number,
	): void {
		// Draw actor class.
	}

	draw_actor_level(_actor: { level: number }, _x: number, _y: number): void {
		// Draw actor level.
	}

	draw_actor_hp(
		_actor: { hp: number; mhp: number },
		_x: number,
		_y: number,
		_width?: number,
	): void {
		// Draw actor HP bar.
	}

	draw_actor_mp(
		_actor: { mp: number; mmp: number },
		_x: number,
		_y: number,
		_width?: number,
	): void {
		// Draw actor MP bar.
	}
}
