import { WindowBase } from "./WindowBase";
import { $game_temp, $input } from "../../shell/globals";

/**
 * 信息窗口 —— 显示 $game_temp.messageText，按 C 关闭。
 * 最小实现：无渐变、无控制字符、无选择项。
 */
export class Window_Message extends WindowBase {
	private _contentsShowing = false;

	constructor() {
		super(80, 304, 480, 160);
		this.visible = false;
		this.z = 9998;
	}

	update(): void {
		super.update();
		// 有等待显示的文字 → 显示
		if (!this._contentsShowing && $game_temp.messageText != null) {
			this._contentsShowing = true;
			$game_temp.messageWindowShowing = true;
			this.visible = true;
			this.refresh();
			return;
		}
		// 显示中，按 C 关闭
		if (this._contentsShowing) {
			if ($input.trigger("C")) {
				this._terminateMessage();
			}
			return;
		}
		// 没有消息但窗口可见 → 隐藏
		if (this.visible && $game_temp.messageText == null) {
			this.visible = false;
			$game_temp.messageWindowShowing = false;
		}
	}

	refresh(): void {
		this.contents.clear();
		if ($game_temp.messageText != null) {
			this.contents.draw_text(
				0,
				0,
				this.contents.width,
				32,
				$game_temp.messageText,
			);
		}
	}

	private _terminateMessage(): void {
		this._contentsShowing = false;
		this.contents.clear();
		// 调用 messageProc 清除解释器等待状态（如果存在）
		if (typeof $game_temp.messageProc === "function") {
			($game_temp.messageProc as () => void)();
		} else if ($game_temp.messageProc != null) {
			console.error(
				"Window_Message: messageProc is not a function, type:",
				typeof $game_temp.messageProc,
			);
		}
		$game_temp.messageText = null;
		$game_temp.messageProc = null;
		$game_temp.messageWindowShowing = false;
		this.visible = false;
	}

	dispose(): void {
		this._terminateMessage();
		super.dispose();
	}
}
