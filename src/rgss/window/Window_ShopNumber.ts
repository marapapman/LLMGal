import { $input } from "../../shell/globals";
import { WindowBase } from "./WindowBase";

export class Window_ShopNumber extends WindowBase {
	private _number = 1;
	private _max = 1;
	private _price = 0;

	constructor(x: number, y: number, width: number, height: number) {
		super(x, y, width, height);
		this.visible = false;
		this.active = false;
		this.refresh();
	}

	get number(): number {
		return this._number;
	}

	set(max: number, price: number): void {
		this._max = Math.max(1, Math.floor(max));
		this._price = Math.max(0, Math.floor(price));
		this._number = 1;
		this.refresh();
	}

	update(): void {
		super.update();
		if (!this.active) {
			return;
		}
		if ($input.trigger("UP")) {
			this._number = Math.min(this._number + 1, this._max);
			this.refresh();
		} else if ($input.trigger("DOWN")) {
			this._number = Math.max(this._number - 1, 1);
			this.refresh();
		}
	}

	refresh(): void {
		super.refresh();
		this.contents.draw_text(
			4,
			0,
			this.contents.width - 8,
			32,
			`数量:${this._number}  总价:${this._number * this._price}`,
			{ align: "left" },
		);
	}
}
