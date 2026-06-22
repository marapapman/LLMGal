import {
	$game_system,
	$game_switches,
	$game_variables,
	$game_self_switches,
	$game_temp,
	$game_party,
	$data_common_events,
	type EventCommand,
	type CommonEventData,
} from "../shell/globals";

const MAX_DEPTH = 100;
const MAX_VARIABLE = 99_999_999;
const MIN_VARIABLE = -99_999_999;

export class Interpreter {
	private _depth: number;
	private _mapId = 0;
	private _eventId = 0;
	private _messageWaiting = false;
	private _moveRouteWaiting = false;
	private _buttonInputVariableId = 0;
	private _waitCount = 0;
	private _childInterpreter: Interpreter | null = null;
	private _branch: Record<number, unknown> = {};
	private _list: EventCommand[] | null = null;
	private _index = 0;

	constructor(depth = 0) {
		this._depth = depth;
		if (depth > MAX_DEPTH) {
			throw new Error("Common event call depth exceeded limit.");
		}
		this.clear();
	}

	clear(): void {
		this._mapId = 0;
		this._eventId = 0;
		this._messageWaiting = false;
		this._moveRouteWaiting = false;
		this._buttonInputVariableId = 0;
		this._waitCount = 0;
		this._childInterpreter = null;
		this._branch = {};
	}

	setup(list: EventCommand[], eventId: number): void {
		this.clear();
		this._mapId = 0;
		this._eventId = eventId;
		this._list = list;
		this._index = 0;
	}

	isRunning(): boolean {
		return this._list != null;
	}

	running(): boolean {
		return this.isRunning();
	}

	isWaiting(): boolean {
		return this._waitCount > 0;
	}

	isFrozen(): boolean {
		return (
			this._messageWaiting ||
			(this._childInterpreter != null && this._childInterpreter.isRunning())
		);
	}

	update(): void {
		if (!this.isRunning()) {
			return;
		}
		if (this._childInterpreter != null) {
			this._childInterpreter.update();
			if (!this._childInterpreter.isRunning()) {
				this._childInterpreter = null;
			}
			if (this._childInterpreter != null) {
				return;
			}
		}
		if (this._messageWaiting) {
			return;
		}
		if (this._moveRouteWaiting) {
			this._moveRouteWaiting = false;
		}
		if (this._buttonInputVariableId > 0) {
			return;
		}
		if (this._waitCount > 0) {
			this._waitCount -= 1;
			return;
		}
		if (this._list == null) {
			return;
		}
		const cmd = this._list[this._index];
		if (this.execute_command(cmd.code) === false) {
			return;
		}
		this._index += 1;
	}

	execute_command(code: number): boolean {
		if (this._list == null || this._index >= this._list.length - 1) {
			this.command_end();
			return true;
		}
		switch (code) {
			case 101:
				return this.command_101();
			case 102:
				return this.command_102();
			case 111:
				return this.command_111();
			case 411:
				return this.command_411();
			case 112:
				return this.command_112();
			case 113:
				return this.command_113();
			case 413:
				return this.command_413();
			case 117:
				return this.command_117();
			case 121:
				return this.command_121();
			case 122:
				return this.command_122();
			case 123:
				return this.command_123();
			case 230:
				return this.command_230();
			case 201:
				return this.command_201();
			case 302:
				return this.command_302();
			case 355:
				return this.command_355();
			default:
				return true;
		}
	}

	private command_end(): void {
		this._list = null;
	}

	private command_skip(indent: number): boolean {
		while (this._index + 1 < this._list!.length) {
			if (this._list![this._index + 1].indent === indent) {
				return true;
			}
			this._index += 1;
		}
		return true;
	}

	private command_101(): boolean {
		if ($game_temp.messageText != null) {
			return false;
		}
		this._messageWaiting = true;
		$game_temp.messageProc = () => {
			this._messageWaiting = false;
		};
		const params = this._list![this._index].parameters;
		$game_temp.messageText = String(params[0]) + "\n";
		while (
			this._index + 1 < this._list!.length - 1 &&
			this._list![this._index + 1].code === 401
		) {
			this._index += 1;
			const nextParams = this._list![this._index].parameters;
			$game_temp.messageText += String(nextParams[0]) + "\n";
		}
		return true;
	}

	private command_102(): boolean {
		if ($game_temp.messageText != null) {
			return false;
		}
		this._messageWaiting = true;
		$game_temp.messageProc = () => {
			this._messageWaiting = false;
		};
		$game_temp.messageText = "";
		$game_temp.choiceStart = 0;
		const currentIndent = this._list![this._index].indent;
		this.setup_choices(this._list![this._index].parameters, currentIndent);
		return true;
	}

	private setup_choices(parameters: unknown[], currentIndent: number): void {
		const choices = parameters[0] as string[];
		$game_temp.choiceMax = choices.length;
		$game_temp.messageText = choices.map((text) => text + "\n").join("");
		$game_temp.choiceCancelType = Number(parameters[1]);
		$game_temp.choiceProc = (n: number) => {
			this._branch[currentIndent] = n;
		};
	}

	private command_111(): boolean {
		let result = false;
		const params = this._list![this._index].parameters;
		const conditionType = Number(params[0]);
		switch (conditionType) {
			case 0: {
				const switchId = Number(params[1]);
				const expectedOn = Number(params[2]) === 0;
				result = $game_switches.isOn(switchId) === expectedOn;
				break;
			}
			case 1: {
				const varId = Number(params[1]);
				const value1 = $game_variables.get(varId);
				const operandType = Number(params[2]);
				const value2 =
					operandType === 0
						? Number(params[3])
						: $game_variables.get(Number(params[3]));
				const op = Number(params[4]);
				switch (op) {
					case 0:
						result = value1 === value2;
						break;
					case 1:
						result = value1 >= value2;
						break;
					case 2:
						result = value1 <= value2;
						break;
					case 3:
						result = value1 > value2;
						break;
					case 4:
						result = value1 < value2;
						break;
					case 5:
						result = value1 !== value2;
						break;
				}
				break;
			}
			case 2: {
				if (this._eventId > 0) {
					const letter = String(params[1]);
					const expectedOn = Number(params[2]) === 0;
					const key = `${this._mapId}_${this._eventId}_${letter}`;
					result = $game_self_switches.get(key) === expectedOn;
				}
				break;
			}
			case 3: {
				if ($game_system.isTimerWorking()) {
					const sec = Math.floor($game_system.timer / 60);
					const type = Number(params[2]);
					const target = Number(params[1]);
					result = type === 0 ? sec >= target : sec <= target;
				}
				break;
			}
			case 7: {
				const type = Number(params[2]);
				const amount = Number(params[1]);
				result =
					type === 0 ? $game_party.gold >= amount : $game_party.gold <= amount;
				break;
			}
		}
		const indent = this._list![this._index].indent;
		if (result) {
			delete this._branch[indent];
			return true;
		}
		this._branch[indent] = false;
		return this.command_skip(indent);
	}

	private command_411(): boolean {
		const indent = this._list![this._index].indent;
		if (this._branch[indent] === false) {
			delete this._branch[indent];
			return true;
		}
		return this.command_skip(indent);
	}

	private command_112(): boolean {
		return true;
	}

	private command_113(): boolean {
		const indent = this._list![this._index].indent;
		let tempIndex = this._index;
		while (true) {
			tempIndex += 1;
			if (tempIndex >= this._list!.length - 1) {
				return true;
			}
			const cmd = this._list![tempIndex];
			if (cmd.code === 413 && cmd.indent < indent) {
				this._index = tempIndex;
				return true;
			}
		}
	}

	private command_413(): boolean {
		const indent = this._list![this._index].indent;
		while (this._index > 0) {
			this._index -= 1;
			const cmd = this._list![this._index];
			if (cmd.indent === indent && cmd.code === 112) {
				return true;
			}
		}
		return true;
	}

	private command_117(): boolean {
		const params = this._list![this._index].parameters;
		const commonEventId = Number(params[0]);
		const commonEvent: CommonEventData | null | undefined =
			$data_common_events[commonEventId];
		if (commonEvent != null) {
			this._childInterpreter = new Interpreter(this._depth + 1);
			this._childInterpreter.setup(commonEvent.list, this._eventId);
		}
		return true;
	}

	private command_121(): boolean {
		const params = this._list![this._index].parameters;
		const startId = Number(params[0]);
		const endId = Number(params[1]);
		const operation = Number(params[2]);
		for (let i = startId; i <= endId; i++) {
			switch (operation) {
				case 0:
					$game_switches.set(i, true);
					break;
				case 1:
					$game_switches.set(i, false);
					break;
				case 2:
					$game_switches.set(i, !$game_switches.isOn(i));
					break;
			}
		}
		return true;
	}

	private command_122(): boolean {
		const params = this._list![this._index].parameters;
		const startId = Number(params[0]);
		const endId = Number(params[1]);
		const operation = Number(params[2]);
		const operandType = Number(params[3]);
		let value = 0;
		switch (operandType) {
			case 0:
				value = Number(params[4]);
				break;
			case 1:
				value = $game_variables.get(Number(params[4]));
				break;
			case 2: {
				const min = Number(params[4]);
				const max = Number(params[5]);
				value = Math.floor(Math.random() * (max - min + 1)) + min;
				break;
			}
		}
		for (let i = startId; i <= endId; i++) {
			switch (operation) {
				case 0:
					$game_variables.set(i, value);
					break;
				case 1:
					$game_variables.set(i, $game_variables.get(i) + value);
					break;
				case 2:
					$game_variables.set(i, $game_variables.get(i) - value);
					break;
				case 3:
					$game_variables.set(i, $game_variables.get(i) * value);
					break;
				case 4: {
					if (value !== 0) {
						$game_variables.set(i, Math.trunc($game_variables.get(i) / value));
					}
					break;
				}
				case 5: {
					if (value !== 0) {
						$game_variables.set(i, $game_variables.get(i) % value);
					}
					break;
				}
			}
			let current = $game_variables.get(i);
			if (current > MAX_VARIABLE) {
				current = MAX_VARIABLE;
			} else if (current < MIN_VARIABLE) {
				current = MIN_VARIABLE;
			}
			$game_variables.set(i, current);
		}
		return true;
	}

	private command_123(): boolean {
		if (this._eventId > 0) {
			const params = this._list![this._index].parameters;
			const letter = String(params[0]);
			const operation = Number(params[1]);
			const key = `${this._mapId}_${this._eventId}_${letter}`;
			$game_self_switches.set(key, operation === 0);
		}
		return true;
	}

	private command_230(): boolean {
		const params = this._list![this._index].parameters;
		this._waitCount = Number(params[0]);
		return true;
	}

	private command_201(): boolean {
		const params = this._list![this._index].parameters;
		const direct = Number(params[0]) === 0;
		$game_temp.playerTransferring = true;
		$game_temp.playerNewMapId = direct
			? Number(params[1])
			: $game_variables.get(Number(params[1]));
		$game_temp.playerNewX = direct
			? Number(params[2])
			: $game_variables.get(Number(params[2]));
		$game_temp.playerNewY = direct
			? Number(params[3])
			: $game_variables.get(Number(params[3]));
		$game_temp.playerNewDirection = Number(params[4]);
		this._index += 1;
		return false;
	}

	private command_302(): boolean {
		$game_temp.battleAbort = true;
		$game_temp.shopCalling = true;
		$game_temp.shopGoods = [this._list![this._index].parameters];
		while (
			this._index + 1 < this._list!.length - 1 &&
			this._list![this._index + 1].code === 605
		) {
			this._index += 1;
			$game_temp.shopGoods.push(this._list![this._index].parameters);
		}
		this._index += 1;
		return false;
	}

	private command_355(): boolean {
		const script = this._collectScriptCommand();
		const studyCall = this._parseStudySceneCall(script);
		if (studyCall != null) {
			$game_temp.studyCalling = true;
			$game_temp.studyId = studyCall.id;
			$game_temp.studyType = studyCall.type;
			$game_temp.studySkillList = [];
			this._index += 1;
			return false;
		}
		const eventCall = this._parseEventSceneCall(script);
		if (eventCall != null) {
			$game_temp.eventCalling = true;
			$game_temp.eventType = eventCall.type;
			$game_temp.eventId = eventCall.id;
			$game_temp.eventNumber = eventCall.number;
			this._index += 1;
			return false;
		}
		return true;
	}

	private _collectScriptCommand(): string {
		let script = String(this._list![this._index].parameters[0] ?? "") + "\n";
		while (
			this._index + 1 < this._list!.length - 1 &&
			this._list![this._index + 1].code === 655
		) {
			this._index += 1;
			script += String(this._list![this._index].parameters[0] ?? "") + "\n";
		}
		return script;
	}

	private _parseStudySceneCall(script: string): { id: number; type: number } | null {
		const match = /Scene_Study\.new\s*\(([^)]*)\)/.exec(script);
		if (match == null) {
			return null;
		}
		const args = match[1]
			.split(",")
			.map((part) => Number(part.trim()))
			.filter((value) => Number.isFinite(value));
		if (args.length === 0) {
			return null;
		}
		return {
			id: Math.max(0, Math.floor(args[0])),
			type: Math.max(0, Math.floor(args[1] ?? 0)),
		};
	}

	private _parseEventSceneCall(
		script: string,
	): { type: number; id: number; number: number } | null {
		const match = /Scene_Event\.new\s*\(([^)]*)\)/.exec(script);
		if (match == null) {
			return null;
		}
		const args = this._parseNumericArgs(match[1]);
		if (args == null || args.length === 0) {
			return null;
		}
		return {
			type: Math.max(0, Math.floor(args[0])),
			id: Math.max(0, Math.floor(args[1] ?? 0)),
			number: Math.max(1, Math.floor(args[2] ?? 1)),
		};
	}

	private _parseNumericArgs(source: string): number[] | null {
		const parts = source.split(",").map((part) => part.trim());
		if (parts.some((part) => part.length === 0)) {
			return null;
		}
		const values = parts.map((part) => Number(part));
		if (values.some((value) => !Number.isFinite(value))) {
			return null;
		}
		return values;
	}
}
