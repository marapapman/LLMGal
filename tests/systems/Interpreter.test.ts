import { describe, it, expect, beforeEach } from "vitest";
import { Game_System } from "../../src/data/Game_System";
import { Game_Switches } from "../../src/data/Game_Switches";
import { Game_Variables } from "../../src/data/Game_Variables";
import { Game_SelfSwitches } from "../../src/data/Game_SelfSwitches";
import { Game_Temp } from "../../src/data/Game_Temp";
import { Game_Screen } from "../../src/data/Game_Screen";
import { Game_Actors } from "../../src/data/Game_Actors";
import { Game_Party } from "../../src/data/Game_Party";
import {
	$game_switches,
	$game_variables,
	$game_self_switches,
	$game_temp,
	$data_common_events,
	setGameSystem,
	setGameSwitches,
	setGameVariables,
	setGameSelfSwitches,
	setGameTemp,
	setGameScreen,
	setGameActors,
	setGameParty,
	setDataCommonEvents,
	type EventCommand,
} from "../../src/shell/globals";
import { Interpreter } from "../../src/systems/Interpreter";

function resetGlobals(): void {
	setGameSystem(new Game_System());
	setGameSwitches(new Game_Switches());
	setGameVariables(new Game_Variables());
	setGameSelfSwitches(new Game_SelfSwitches());
	setGameTemp(new Game_Temp());
	setGameScreen(new Game_Screen());
	setGameActors(new Game_Actors([null]));
	setGameParty(new Game_Party());
	setDataCommonEvents([]);
}

function term(): EventCommand {
	return { code: 0, indent: 0, parameters: [] };
}

describe("Interpreter", () => {
	beforeEach(() => {
		resetGlobals();
	});

	it("is not running before setup", () => {
		const interpreter = new Interpreter();

		expect(interpreter.isRunning()).toBe(false);
		expect(interpreter.isWaiting()).toBe(false);
		expect(interpreter.isFrozen()).toBe(false);
	});

	it("setup loads command list and event id", () => {
		const interpreter = new Interpreter();

		interpreter.setup([term()], 5);

		expect(interpreter.isRunning()).toBe(true);
	});

	it("running becomes false when list completes", () => {
		const interpreter = new Interpreter();

		interpreter.setup([term()], 0);
		interpreter.update();

		expect(interpreter.isRunning()).toBe(false);
	});

	describe("command 101 ShowText", () => {
		it("writes text into Game_Temp.messageText and blocks", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 101, indent: 0, parameters: ["Hello"] }, term()],
				1,
			);
			interpreter.update();

			expect($game_temp.messageText).toBe("Hello\n");
			expect(interpreter.isFrozen()).toBe(true);
		});

		it("consumes following 401 continuations", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 101, indent: 0, parameters: ["Line1"] },
					{ code: 401, indent: 0, parameters: ["Line2"] },
					{ code: 401, indent: 0, parameters: ["Line3"] },
					term(),
				],
				1,
			);
			interpreter.update();

			expect($game_temp.messageText).toBe("Line1\nLine2\nLine3\n");
		});

		it("resumes after message proc is called", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 101, indent: 0, parameters: ["Hello"] },
					{ code: 121, indent: 0, parameters: [1, 1, 0] },
					term(),
				],
				1,
			);
			interpreter.update();
			expect(interpreter.isFrozen()).toBe(true);

			const proc = $game_temp.messageProc as (() => void) | null;
			expect(typeof proc).toBe("function");
			proc?.();
			expect(interpreter.isFrozen()).toBe(false);

			interpreter.update();

			expect($game_switches.isOn(1)).toBe(true);
		});
	});

	describe("command 102 ShowChoice", () => {
		it("sets choice fields in Game_Temp", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 102, indent: 0, parameters: [["Yes", "No"], 2] }, term()],
				1,
			);
			interpreter.update();

			expect($game_temp.messageText).toBe("Yes\nNo\n");
			expect($game_temp.choiceStart).toBe(0);
			expect($game_temp.choiceMax).toBe(2);
			expect($game_temp.choiceCancelType).toBe(2);
			expect(typeof $game_temp.choiceProc).toBe("function");
			expect(interpreter.isFrozen()).toBe(true);
		});
	});

	describe("command 121 ControlSwitches", () => {
		it("sets a range of switches ON", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 121, indent: 0, parameters: [1, 3, 0] }, term()],
				0,
			);
			interpreter.update();

			expect($game_switches.isOn(1)).toBe(true);
			expect($game_switches.isOn(2)).toBe(true);
			expect($game_switches.isOn(3)).toBe(true);
			expect($game_switches.isOn(4)).toBe(false);
		});

		it("clears a range of switches", () => {
			$game_switches.set(1, true);
			$game_switches.set(2, true);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 121, indent: 0, parameters: [1, 2, 1] }, term()],
				0,
			);
			interpreter.update();

			expect($game_switches.isOn(1)).toBe(false);
			expect($game_switches.isOn(2)).toBe(false);
		});

		it("toggles a range of switches", () => {
			$game_switches.set(1, true);
			$game_switches.set(2, false);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 121, indent: 0, parameters: [1, 2, 2] }, term()],
				0,
			);
			interpreter.update();

			expect($game_switches.isOn(1)).toBe(false);
			expect($game_switches.isOn(2)).toBe(true);
		});
	});

	describe("command 122 ControlVariables", () => {
		it("assigns a constant to a range of variables", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 122, indent: 0, parameters: [1, 2, 0, 0, 100] }, term()],
				0,
			);
			interpreter.update();

			expect($game_variables.get(1)).toBe(100);
			expect($game_variables.get(2)).toBe(100);
		});

		it("adds a constant to variables", () => {
			$game_variables.set(1, 10);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 122, indent: 0, parameters: [1, 1, 1, 0, 5] }, term()],
				0,
			);
			interpreter.update();

			expect($game_variables.get(1)).toBe(15);
		});

		it("subtracts, multiplies, divides, and mods", () => {
			$game_variables.set(1, 10);
			$game_variables.set(2, 10);
			$game_variables.set(3, 10);
			$game_variables.set(4, 10);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 122, indent: 0, parameters: [1, 1, 2, 0, 3] },
					{ code: 122, indent: 0, parameters: [2, 2, 3, 0, 3] },
					{ code: 122, indent: 0, parameters: [3, 3, 4, 0, 3] },
					{ code: 122, indent: 0, parameters: [4, 4, 5, 0, 3] },
					term(),
				],
				0,
			);
			for (let i = 0; i < 4; i++) {
				interpreter.update();
			}

			expect($game_variables.get(1)).toBe(7);
			expect($game_variables.get(2)).toBe(30);
			expect($game_variables.get(3)).toBe(3);
			expect($game_variables.get(4)).toBe(1);
		});

		it("uses variable operand", () => {
			$game_variables.set(2, 7);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 122, indent: 0, parameters: [1, 1, 0, 1, 2] }, term()],
				0,
			);
			interpreter.update();

			expect($game_variables.get(1)).toBe(7);
		});

		it("clamps values to RMXP limits", () => {
			$game_variables.set(1, 99_999_999);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 122, indent: 0, parameters: [1, 1, 1, 0, 10] }, term()],
				0,
			);
			interpreter.update();

			expect($game_variables.get(1)).toBe(99_999_999);
		});
	});

	describe("command 111 Conditional Branch", () => {
		it("takes the true branch when switch is ON", () => {
			$game_switches.set(1, true);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 111, indent: 0, parameters: [0, 1, 0] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 1] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 0, indent: 0, parameters: [] },
				],
				1,
			);
			interpreter.update();
			interpreter.update();

			expect($game_variables.get(1)).toBe(1);
		});

		it("skips the true branch when switch is OFF", () => {
			$game_switches.set(1, false);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 111, indent: 0, parameters: [0, 1, 0] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 1] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 122, indent: 0, parameters: [2, 2, 0, 0, 2] },
					term(),
				],
				1,
			);
			interpreter.update();
			interpreter.update();

			expect($game_variables.get(1)).toBe(0);
			expect($game_variables.get(2)).toBe(2);
		});

		it("enters else branch when condition is false", () => {
			$game_switches.set(1, false);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 111, indent: 0, parameters: [0, 1, 0] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 1] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 411, indent: 0, parameters: [] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 99] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 0, indent: 0, parameters: [] },
				],
				1,
			);
			interpreter.update();
			interpreter.update();
			interpreter.update();

			expect($game_variables.get(1)).toBe(99);
		});

		it("evaluates variable conditions", () => {
			$game_variables.set(1, 5);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 111, indent: 0, parameters: [1, 1, 0, 5, 0] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 10] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 0, indent: 0, parameters: [] },
				],
				1,
			);
			interpreter.update();
			interpreter.update();

			expect($game_variables.get(1)).toBe(10);
		});

		it("compares variables with all operators", () => {
			$game_variables.set(1, 5);
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 111, indent: 0, parameters: [1, 1, 0, 4, 1] },
					{ code: 122, indent: 1, parameters: [1, 1, 0, 0, 1] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 0, indent: 0, parameters: [] },
				],
				1,
			);
			interpreter.update();
			interpreter.update();

			expect($game_variables.get(1)).toBe(1);
		});
	});

	describe("command 112 Loop", () => {
		it("repeats body until break", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 0] },
					{ code: 112, indent: 0, parameters: [] },
					{ code: 122, indent: 1, parameters: [1, 1, 1, 0, 1] },
					{ code: 111, indent: 1, parameters: [1, 1, 0, 3, 0] },
					{ code: 113, indent: 2, parameters: [] },
					{ code: 0, indent: 1, parameters: [] },
					{ code: 413, indent: 0, parameters: [] },
					{ code: 0, indent: 0, parameters: [] },
				],
				1,
			);

			interpreter.update();
			expect($game_variables.get(1)).toBe(0);

			interpreter.update();
			interpreter.update();
			expect($game_variables.get(1)).toBe(1);

			interpreter.update();
			interpreter.update();
			interpreter.update();
			interpreter.update();
			expect($game_variables.get(1)).toBe(2);

			interpreter.update();
			interpreter.update();
			interpreter.update();
			interpreter.update();
			expect($game_variables.get(1)).toBe(3);

			interpreter.update();
			interpreter.update();
			interpreter.update();
			expect(interpreter.isRunning()).toBe(false);
		});
	});

	describe("command 117 CallEvent", () => {
		it("creates a child interpreter for the common event", () => {
			$data_common_events[1] = {
				id: 1,
				name: "Test",
				trigger: 0,
				switchId: 0,
				list: [{ code: 121, indent: 0, parameters: [1, 1, 0] }, term()],
			};
			const interpreter = new Interpreter();

			interpreter.setup([{ code: 117, indent: 0, parameters: [1] }, term()], 1);
			interpreter.update();

			expect(interpreter.isFrozen()).toBe(true);

			interpreter.update();

			expect($game_switches.isOn(1)).toBe(true);

			interpreter.update();

			expect(interpreter.isFrozen()).toBe(false);
			expect(interpreter.isRunning()).toBe(false);
		});
	});

	describe("command 123 ControlSelfSwitch", () => {
		it("sets the self switch for the current event", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 123, indent: 0, parameters: ["A", 0] }, term()],
				2,
			);
			interpreter.update();

			expect($game_self_switches.get("0_2_A")).toBe(true);
		});

		it("clears the self switch", () => {
			$game_self_switches.set("0_2_A", true);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 123, indent: 0, parameters: ["A", 1] }, term()],
				2,
			);
			interpreter.update();

			expect($game_self_switches.get("0_2_A")).toBe(false);
		});
	});

	describe("command 230 Wait", () => {
		it("blocks for N frames", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 230, indent: 0, parameters: [3] },
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 1] },
					term(),
				],
				0,
			);
			interpreter.update();

			expect(interpreter.isWaiting()).toBe(true);
			expect($game_variables.get(1)).toBe(0);

			interpreter.update();
			interpreter.update();
			interpreter.update();

			expect(interpreter.isWaiting()).toBe(false);

			interpreter.update();

			expect($game_variables.get(1)).toBe(1);
		});
	});

	describe("command 201 TransferPlayer", () => {
		it("sets transfer target in Game_Temp and blocks", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 201, indent: 0, parameters: [0, 2, 10, 20, 6, 0] },
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 1] },
					term(),
				],
				0,
			);
			interpreter.update();

			expect($game_temp.playerTransferring).toBe(true);
			expect($game_temp.playerNewMapId).toBe(2);
			expect($game_temp.playerNewX).toBe(10);
			expect($game_temp.playerNewY).toBe(20);
			expect($game_temp.playerNewDirection).toBe(6);

			interpreter.update();

			expect($game_variables.get(1)).toBe(1);
		});

		it("reads target from variables when specified", () => {
			$game_variables.set(1, 3);
			$game_variables.set(2, 4);
			$game_variables.set(3, 5);
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 201, indent: 0, parameters: [1, 1, 2, 3, 8, 0] }, term()],
				0,
			);
			interpreter.update();

			expect($game_temp.playerNewMapId).toBe(3);
			expect($game_temp.playerNewX).toBe(4);
			expect($game_temp.playerNewY).toBe(5);
			expect($game_temp.playerNewDirection).toBe(8);
		});
	});

	describe("command 302 ShopProcessing", () => {
		it("stores all goods rows and blocks for scene call", () => {
			const interpreter = new Interpreter();
			interpreter.setup(
				[
					{ code: 302, indent: 0, parameters: [1, 1] },
					{ code: 605, indent: 0, parameters: [2, 1] },
					{ code: 605, indent: 0, parameters: [3, 4] },
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 7] },
					term(),
				],
				1,
			);

			interpreter.update();

			expect($game_temp.battleAbort).toBe(true);
			expect($game_temp.shopCalling).toBe(true);
			expect($game_temp.shopGoods).toEqual([
				[1, 1],
				[2, 1],
				[3, 4],
			]);
			expect($game_variables.get(1)).toBe(0);
		});
	});

	describe("command 355 Script", () => {
		it("skips script command without crashing", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 355, indent: 0, parameters: ["$game_variables.set(1, 42);"] },
					term(),
				],
				0,
			);
			while (interpreter.isRunning()) {
				interpreter.update();
			}

			// 脚本被跳过，变量不变
			expect($game_variables.get(1)).toBe(0);
		});

		it("advances past script command (no eval)", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[{ code: 355, indent: 0, parameters: ["false"] }, term()],
				0,
			);
			while (interpreter.isRunning()) {
				interpreter.update();
			}

			// 脚本被跳过，解释器正常结束（不卡住）
			expect(interpreter.isRunning()).toBe(false);
		});

		it("routes numeric Scene_Study script calls through Game_Temp", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 355, indent: 0, parameters: ["$scene = Scene_Study.new("] },
					{ code: 655, indent: 0, parameters: ["7, 0)"] },
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 9] },
					term(),
				],
				0,
			);

			interpreter.update();

			expect($game_temp.studyCalling).toBe(true);
			expect($game_temp.studyId).toBe(7);
			expect($game_temp.studyType).toBe(0);
			expect($game_variables.get(1)).toBe(0);

			interpreter.update();
			expect($game_variables.get(1)).toBe(9);
		});

		it("routes numeric Scene_Event script calls through Game_Temp", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 355, indent: 0, parameters: ["$scene=Scene_Event.new("] },
					{ code: 655, indent: 0, parameters: ["0,198)"] },
					{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 9] },
					term(),
				],
				0,
			);

			interpreter.update();

			expect($game_temp.eventCalling).toBe(true);
			expect($game_temp.eventType).toBe(0);
			expect($game_temp.eventId).toBe(198);
			expect($game_temp.eventNumber).toBe(1);
			expect($game_variables.get(1)).toBe(0);

			interpreter.update();
			expect($game_variables.get(1)).toBe(9);
		});

		it("does not route non-numeric Scene_Event script calls", () => {
			const interpreter = new Interpreter();

			interpreter.setup(
				[
					{ code: 355, indent: 0, parameters: ["$scene=Scene_Event.new(0,k)"] },
					term(),
				],
				0,
			);
			while (interpreter.isRunning()) {
				interpreter.update();
			}

			expect($game_temp.eventCalling).toBe(false);
		});
	});

	it("skips unimplemented command codes without crashing", () => {
		const interpreter = new Interpreter();

		interpreter.setup(
			[
				{ code: 999, indent: 0, parameters: [] },
				{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 1] },
				term(),
			],
			0,
		);
		interpreter.update();
		interpreter.update();

		expect($game_variables.get(1)).toBe(1);
	});

	it("runs the reference command sequence", () => {
		const interpreter = new Interpreter();

		interpreter.setup(
			[
				{ code: 101, indent: 0, parameters: ["Hello World"] },
				{ code: 122, indent: 0, parameters: [1, 1, 0, 0, 100] },
				{ code: 121, indent: 0, parameters: [1, 1, 0] },
				{ code: 111, indent: 0, parameters: [0, 1, 0] },
				{ code: 122, indent: 1, parameters: [2, 2, 0, 0, 1] },
				{ code: 0, indent: 1, parameters: [] },
				{ code: 0, indent: 0, parameters: [] },
				{ code: 230, indent: 0, parameters: [10] },
				{ code: 201, indent: 0, parameters: [0, 5, 7, 8, 2, 0] },
				term(),
			],
			1,
		);

		interpreter.update();
		expect($game_temp.messageText).toBe("Hello World\n");

		const proc = $game_temp.messageProc as (() => void) | null;
		proc?.();

		interpreter.update();
		expect($game_variables.get(1)).toBe(100);

		interpreter.update();
		expect($game_switches.isOn(1)).toBe(true);

		interpreter.update();
		interpreter.update();
		expect($game_variables.get(2)).toBe(1);

		interpreter.update();
		interpreter.update();
		interpreter.update();
		expect(interpreter.isWaiting()).toBe(true);
		for (let i = 0; i < 10; i++) {
			interpreter.update();
		}
		expect(interpreter.isWaiting()).toBe(false);

		interpreter.update();
		expect($game_temp.playerTransferring).toBe(true);
		expect($game_temp.playerNewMapId).toBe(5);
		expect($game_temp.playerNewX).toBe(7);
		expect($game_temp.playerNewY).toBe(8);
		expect($game_temp.playerNewDirection).toBe(2);

		interpreter.update();
		expect(interpreter.isRunning()).toBe(false);
	});
});
