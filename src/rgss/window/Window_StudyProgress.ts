import { WindowBase } from "./WindowBase";

export class Window_StudyProgress extends WindowBase {
	private _points = 0;
	private _required = 1;
	private _level = 0;

	constructor(x: number, y: number, width: number, height: number) {
		super(x, y, width, height);
		this.visible = false;
		this.active = false;
		this.refresh();
	}

	get points(): number {
		return this._points;
	}

	get required(): number {
		return this._required;
	}

	get level(): number {
		return this._level;
	}

	get ratio(): number {
		return Math.min(1, this._points / this._required);
	}

	setProgress(points: number, required: number, level: number): void {
		this._points = Math.max(0, Math.floor(points));
		this._required = Math.max(1, Math.floor(required));
		this._level = Math.max(0, Math.floor(level));
		this.refresh();
	}

	refresh(): void {
		super.refresh();
		const barWidth = 200;
		const filled = Math.floor(barWidth * this.ratio);
		this.contents.fill_rect(5, 9, barWidth, 1, "#FFFFFF");
		this.contents.fill_rect(5, 24, barWidth, 1, "#FFFFFF");
		this.contents.fill_rect(5, 9, 1, 15, "#FFFFFF");
		this.contents.fill_rect(205, 9, 1, 16, "#FFFFFF");
		this.contents.fill_rect(5, 9, filled, 15, "#FFFFFF");
		this.contents.draw_text(
			216,
			0,
			Math.max(80, this.contents.width - 216),
			32,
			`${this._points}/${this._required} Lv.${this._level}`,
			{ align: "left" },
		);
	}
}
