import { WindowBase } from "./WindowBase";

export type ShopMode = "buy" | "sell";

export class Window_ShopDialog extends WindowBase {
	private readonly _mode: ShopMode;

	constructor(mode: ShopMode) {
		super(0, 0, 640, 64);
		this._mode = mode;
		this.refresh();
	}

	refresh(): void {
		super.refresh();
		this.contents.draw_text(
			4,
			0,
			this.contents.width - 8,
			32,
			this._mode === "buy" ? "要买什么？" : "要卖什么？",
			{ align: "left" },
		);
	}
}
