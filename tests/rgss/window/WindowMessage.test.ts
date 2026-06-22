import { beforeEach, describe, expect, it, vi } from "vitest";
import { Game_Temp } from "../../../src/data/Game_Temp";
import { Input } from "../../../src/rgss/Input";
import { Window_Message } from "../../../src/rgss/window/Window_Message";
import {
	$game_temp,
	$input,
	setGameTemp,
	setInput,
} from "../../../src/shell/globals";

function resetGlobals(): void {
	setGameTemp(new Game_Temp());
	setInput(new Input());
}

describe("Window_Message", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("shows pending message text and marks the message window as showing", () => {
		const win = new Window_Message();
		$game_temp.messageText = "Hello\n";

		win.update();

		expect(win.visible).toBe(true);
		expect($game_temp.messageWindowShowing).toBe(true);
		expect(win.contents.textOps.map((op) => op.text).join("\n")).toContain(
			"Hello",
		);
	});

	it("closes the message on confirm and calls messageProc", () => {
		const win = new Window_Message();
		const messageProc = vi.fn();
		$game_temp.messageText = "Close me\n";
		$game_temp.messageProc = messageProc;

		win.update();
		$input.injectKeyDown("Enter");
		$input.update();
		win.update();

		expect(messageProc).toHaveBeenCalledOnce();
		expect($game_temp.messageText).toBeNull();
		expect($game_temp.messageProc).toBeNull();
		expect($game_temp.messageWindowShowing).toBe(false);
		expect(win.visible).toBe(false);
	});

	it("hides a stale visible window when there is no message text", () => {
		const win = new Window_Message();
		win.visible = true;
		$game_temp.messageWindowShowing = true;

		win.update();

		expect(win.visible).toBe(false);
		expect($game_temp.messageWindowShowing).toBe(false);
	});

	it("clears message state on dispose even when messageProc is invalid", () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const win = new Window_Message();
		$game_temp.messageText = "Bad proc\n";
		$game_temp.messageProc = { notCallable: true };

		win.update();
		win.dispose();

		expect(errorSpy).toHaveBeenCalledWith(
			"Window_Message: messageProc is not a function, type:",
			"object",
		);
		expect($game_temp.messageText).toBeNull();
		expect($game_temp.messageProc).toBeNull();
		expect($game_temp.messageWindowShowing).toBe(false);
		errorSpy.mockRestore();
	});
});
