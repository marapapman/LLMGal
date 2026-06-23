import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const targetUrl = process.argv[2] ?? "http://127.0.0.1:5175/";
const outputDir = process.env.LLMGAL_BROWSER_SMOKE_DIR ??
	path.join(tmpdir(), "llmgal-browser-smoke");
const chromeBin = process.env.CHROME_BIN ?? "chromium-browser";

const keyDefs = {
	Enter: { key: "Enter", code: "Enter", vk: 13 },
	Escape: { key: "Escape", code: "Escape", vk: 27 },
	ArrowDown: { key: "ArrowDown", code: "ArrowDown", vk: 40 },
	KeyH: { key: "h", code: "KeyH", vk: 72, text: "h" },
	KeyE: { key: "e", code: "KeyE", vk: 69, text: "e" },
	KeyR: { key: "r", code: "KeyR", vk: 82, text: "r" },
	KeyO: { key: "o", code: "KeyO", vk: 79, text: "o" },
};

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function assert(condition, message) {
	if (!condition) {
		throw new Error(message);
	}
}

function describeRemote(value) {
	if (value == null) return "";
	if ("value" in value) return JSON.stringify(value.value);
	return value.description ?? value.unserializableValue ?? value.type ?? "";
}

async function waitFor(fn, message, timeoutMs = 10000) {
	const started = Date.now();
	let lastError;
	while (Date.now() - started < timeoutMs) {
		try {
			const value = await fn();
			if (value) return value;
		} catch (error) {
			lastError = error;
		}
		await delay(100);
	}
	throw new Error(
		lastError == null ? message : `${message}: ${lastError.message}`,
	);
}

async function startChrome() {
	const userDataDir = mkdtempSync(path.join(tmpdir(), "llmgal-chrome-"));
	const args = [
		"--headless=new",
		"--disable-gpu",
		"--no-sandbox",
		"--remote-debugging-port=0",
		`--user-data-dir=${userDataDir}`,
		"about:blank",
	];
	const proc = spawn(chromeBin, args, {
		stdio: ["ignore", "ignore", "pipe"],
	});

	let stderr = "";
	const wsUrl = await new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			reject(new Error(`Timed out starting Chrome. stderr:\n${stderr}`));
		}, 15000);
		proc.stderr.on("data", (chunk) => {
			stderr += chunk.toString();
			const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
			if (match) {
				clearTimeout(timer);
				resolve(match[1]);
			}
		});
		proc.on("error", (error) => {
			clearTimeout(timer);
			reject(error);
		});
		proc.on("exit", (code) => {
			clearTimeout(timer);
			reject(new Error(`Chrome exited early with code ${code}. stderr:\n${stderr}`));
		});
	});

	return {
		port: new URL(wsUrl).port,
		async close() {
			proc.kill("SIGTERM");
			await delay(300);
			rmSync(userDataDir, { recursive: true, force: true });
		},
	};
}

class CdpClient {
	constructor(wsUrl) {
		this.ws = new WebSocket(wsUrl);
		this.nextId = 1;
		this.pending = new Map();
		this.handlers = new Map();
	}

	async open() {
		await new Promise((resolve, reject) => {
			this.ws.addEventListener("open", resolve, { once: true });
			this.ws.addEventListener("error", reject, { once: true });
		});
		this.ws.addEventListener("message", (event) => {
			const message = JSON.parse(event.data.toString());
			if (message.id != null) {
				const pending = this.pending.get(message.id);
				if (pending == null) return;
				this.pending.delete(message.id);
				if (message.error) {
					pending.reject(
						new Error(`${message.error.message}: ${message.error.data ?? ""}`),
					);
				} else {
					pending.resolve(message.result ?? {});
				}
				return;
			}
			for (const handler of this.handlers.get(message.method) ?? []) {
				handler(message.params ?? {});
			}
		});
	}

	on(method, handler) {
		const list = this.handlers.get(method) ?? [];
		list.push(handler);
		this.handlers.set(method, list);
	}

	send(method, params = {}) {
		const id = this.nextId++;
		this.ws.send(JSON.stringify({ id, method, params }));
		return new Promise((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
		});
	}

	close() {
		this.ws.close();
	}
}

async function connectPage(port) {
	const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) =>
		r.json(),
	);
	const page = targets.find((target) => target.type === "page");
	assert(page?.webSocketDebuggerUrl, "No Chrome page target found");
	const cdp = new CdpClient(page.webSocketDebuggerUrl);
	await cdp.open();
	return cdp;
}

async function evaluate(cdp, expression) {
	const result = await cdp.send("Runtime.evaluate", {
		expression,
		awaitPromise: true,
		returnByValue: true,
		userGesture: true,
	});
	if (result.exceptionDetails) {
		throw new Error(
			result.exceptionDetails.exception?.description ??
				result.exceptionDetails.text ??
				"Runtime.evaluate failed",
		);
	}
	return result.result?.value;
}

async function appState(cdp) {
	return evaluate(
		cdp,
		`(() => {
			const party = globalThis.__game_party;
			const task = globalThis.__game_task;
			const map = globalThis.__game_map;
			const player = globalThis.__game_player;
			const scene = globalThis.__scene_registry?.$scene ?? null;
			const actor = party?.actors?.[0] ?? globalThis.__game_actor ?? null;
			const badMan = globalThis.__game_temp?.badMan ?? null;
			const mapEvents = map?.events?.values ? [...map.events.values()] : [];
			const helpWindow = scene?.helpWindow ?? null;
			const confirmWindow = scene?._confirmWindow ?? null;
			const gameWindow = scene?._gameWindow ?? null;
			const swordWindow = scene?._swordWindow ?? null;
			const stepWindow = scene?._stepWindow ?? null;
			const nameWindow = scene?._nameWindow ?? null;
			const shopBuySelected = scene?.buyWindow?.selectedGood ?? null;
			const helpText = helpWindow == null
				? null
				: [helpWindow.text ?? "", helpWindow.text2 ?? ""]
					.filter((entry) => entry.length > 0)
					.join("\\n");
			return {
				sceneName: scene?.sceneName ?? globalThis.__current_scene_name ?? null,
				endingId: scene?.endingId ?? null,
				canvasCount: document.querySelectorAll("canvas").length,
				actorCount: party?.actors?.length ?? 0,
				actorName: actor?.name ?? null,
				actorHp: actor?.hp ?? null,
				actorMaxhp: actor?.maxhp ?? null,
				mapId: map?.mapId ?? null,
				player: player
					? { x: player.x, y: player.y, direction: player.direction }
					: null,
				gold: party?.gold ?? 0,
				taskFreeWork: task?.freeWork ?? null,
				taskFindType: task?.findType ?? null,
				taskFindId: task?.findId ?? null,
				taskKillId: task?.killId ?? null,
				taskKillName: task?.killName ?? null,
				taskWantedPlace: task?.wantedPlace ?? null,
				taskWantedName: task?.wantedName ?? null,
				taskWantedTime: task?.wantedTime ?? null,
				taskWantedReward: task?.wantedReward ?? null,
				taskStoneTime: task?.stoneTime ?? null,
				taskGuReward: task?.guReward ?? null,
				taskFinishFlag: task?.finishFlag ?? null,
				toEnd: globalThis.__game_temp?.toEnd ?? null,
				bossBattle: globalThis.__game_temp?.bossBattle ?? null,
				actorExp: actor?.exp ?? null,
				actorMorals: actor?.morals ?? null,
				actorTaskKill: actor?.taskKill ?? null,
				actorBadmanKill: actor?.badmanKill ?? null,
				tanId: actor?.tanId ?? null,
				swordBattle: actor?.swordBattle ?? null,
				swordType: actor?.swordType ?? null,
				inputName: actor?.inputName ?? null,
				swordName: actor?.swordName ?? null,
				swordTimes: actor?.swordTimes ?? null,
				sword1: actor?.sword1 ?? null,
				haveNewHome: actor?.haveNewHome ?? null,
				roomLevel: actor?.roomLevel ?? null,
				badmanPlace: globalThis.__game_temp?.badmanPlace ?? null,
				badmanName: badMan?.name ?? null,
				badmanX: badMan?.x ?? null,
				badmanY: badMan?.y ?? null,
				badmanEventOnMap: mapEvents.some((event) =>
					event.x === badMan?.x &&
					event.y === badMan?.y &&
					(
						event.characterName === badMan?.pages?.[0]?.graphic?.character_name ||
						event._eventData?.name === badMan?.name
					)
				),
				pot: actor?.pot ?? null,
				actorDance: actor?.dance ?? null,
				actorBall: actor?.ball ?? null,
				coupleKungfuList: actor?.coupleKungfuList?.map?.((entry) => [...entry]) ?? [],
				kungfuList: actor?.kungfuList?.map?.((entry) => ({ ...entry })) ?? [],
				kungfu12Equipped: actor?.kungfuList?.find?.((entry) => entry.id === 12)?.equipped ?? false,
				teacherId: actor?.teacherId ?? null,
				classId: actor?.classId ?? null,
				kungfu11Level: actor?.getKungfuLevel?.(11) ?? null,
				sceneNpcId: scene?.npcId ?? null,
				sceneEventType: scene?.eventType ?? null,
				sceneEventNumber: scene?.eventNumber ?? null,
				helpText,
				confirmWindowVisible: confirmWindow?.visible ?? false,
				gameWindowVisible: gameWindow?.visible ?? false,
				swordWindowVisible: swordWindow?.visible ?? false,
				stepWindowVisible: stepWindow?.visible ?? false,
				nameWindowVisible: nameWindow?.visible ?? false,
				nameWindowCommands: nameWindow == null
					? []
					: Array.from({ length: nameWindow.item_max ?? 0 }, (_entry, index) =>
						nameWindow.get_command_name?.(index) ?? ""
					),
				statusText: scene?.statusWindow?.contents?.textOps
					?.map?.((op) => op.text)
					?.join?.("\\n") ?? null,
				shopBuySelected: shopBuySelected == null
					? null
					: {
							id: shopBuySelected.id,
							name: shopBuySelected.name,
						},
				skillCategoryActive: scene?.categoryWindow?.active ?? null,
				skillCategoryIndex: scene?.categoryWindow?.index ?? null,
				skillWindowActive: scene?.skillWindow?.active ?? null,
				skillSelectedId: scene?.skillWindow?.selectedSkill?.id ?? null,
				skillSelectedPoints: scene?.skillWindow?.selectedSkill?.points ?? null,
				skillSelectedLevel: scene?.skillWindow?.selectedSkill?.level ?? null,
				skillEntries: scene?.skillWindow?.entries?.map?.((entry) => ({
					id: entry.id,
					name: entry.name,
					level: entry.level,
					points: entry.points,
					equipped: entry.equipped,
				})) ?? [],
				practicePhase: scene?.sceneName === "Scene_Practice" ? scene?.phase ?? null : null,
				practiceSelectedKungfuId: scene?.sceneName === "Scene_Practice" ? scene?.selectedKungfuId ?? null : null,
				practiceProgressVisible: scene?.sceneName === "Scene_Practice"
					? scene?.progressWindow?.visible ?? false
					: false,
				practiceProgressPoints: scene?.sceneName === "Scene_Practice"
					? scene?.progressWindow?.points ?? null
					: null,
				practiceProgressLevel: scene?.sceneName === "Scene_Practice"
					? scene?.progressWindow?.level ?? null
					: null,
				battlePhase: scene?.phase ?? null,
				miniGameScore: scene?.score ?? null,
				miniGameDirection: scene?.currentDirection ?? null,
				throwBallStep: scene?.step ?? null,
				throwBallX: scene?.ballX ?? null,
				battleEnemyIds: scene?.troop?.enemies?.map?.((enemy) => enemy.id) ?? [],
				battleEnemyNames: scene?.troop?.enemies?.map?.((enemy) => enemy.name) ?? [],
				marryStep: scene?.marryStep ?? null,
				coupleSentMessages: scene?.coupleSentMessages ?? [],
				talkStep: scene?.talkStep ?? null,
				item1Count: party?.itemNumber?.(1) ?? 0,
				item2Count: party?.itemNumber?.(2) ?? 0,
				item6Count: party?.itemNumber?.(6) ?? 0,
				item16Count: party?.itemNumber?.(16) ?? 0,
				item17Count: party?.itemNumber?.(17) ?? 0,
				item18Count: party?.itemNumber?.(18) ?? 0,
				item21Count: party?.itemNumber?.(21) ?? 0,
				weaponCount: party?.weaponNumber?.(1) ?? 0,
				weapon2Count: party?.weaponNumber?.(2) ?? 0,
				weapon5Count: party?.weaponNumber?.(5) ?? 0,
				weapon8Count: party?.weaponNumber?.(8) ?? 0,
				weapon15Count: party?.weaponNumber?.(15) ?? 0,
				weapon21Count: party?.weaponNumber?.(21) ?? 0,
				weapon25Count: party?.weaponNumber?.(25) ?? 0,
				weapon31Count: party?.weaponNumber?.(31) ?? 0,
				armorCount: party?.armorNumber?.(1) ?? 0,
				armor2Count: party?.armorNumber?.(2) ?? 0,
				armor3Count: party?.armorNumber?.(3) ?? 0,
				armor31Count: party?.armorNumber?.(31) ?? 0,
				equips: actor?.equips?.map((item) =>
					item == null
						? null
						: {
								id: item.id,
								name: item.name ?? "",
								atk: item.atk ?? null,
								type: item.type ?? null,
							},
				) ?? [],
				hasSave1: globalThis.localStorage?.getItem("rmxp_save_1") != null,
			};
		})()`,
	);
}

async function waitForScene(cdp, name, message, timeoutMs = 10000) {
	return waitFor(async () => {
		const state = await appState(cdp);
		return state.sceneName === name ? state : null;
	}, message ?? `Scene did not switch to ${name}`, timeoutMs);
}

async function waitForSceneWithTicks(cdp, name, message, timeoutMs = 10000) {
	return waitFor(async () => {
		await tickFrames(cdp, 1);
		const state = await appState(cdp);
		return state.sceneName === name ? state : null;
	}, message ?? `Scene did not switch to ${name}`, timeoutMs);
}

async function waitForStateWithTicks(cdp, fn, message, timeoutMs = 10000) {
	return waitFor(async () => {
		await tickFrames(cdp, 1);
		return fn();
	}, message, timeoutMs);
}

async function callGameEvent(cdp, eventType, eventId = 0, eventNumber = 1) {
	await evaluate(
		cdp,
		`(() => {
			globalThis.__game_temp.eventCalling = true;
			globalThis.__game_temp.eventType = ${JSON.stringify(eventType)};
			globalThis.__game_temp.eventId = ${JSON.stringify(eventId)};
			globalThis.__game_temp.eventNumber = ${JSON.stringify(eventNumber)};
			return true;
		})()`,
	);
	return waitFor(async () => {
		const state = await appState(cdp);
		return state.sceneName === "Scene_Event" &&
			state.sceneEventType === eventType &&
			state.sceneNpcId === eventId
			? state
			: null;
	}, `Scene_Event did not open for event type ${eventType} id ${eventId}`);
}

async function openRealMapNpcEvent(cdp, { mapId, x, y, direction, npcId }) {
	await evaluate(
		cdp,
		`(() => {
			const temp = globalThis.__game_temp;
			if (!temp) throw new Error("game temp is not initialized");
			temp.playerTransferring = true;
			temp.playerNewMapId = ${JSON.stringify(mapId)};
			temp.playerNewX = ${JSON.stringify(x)};
			temp.playerNewY = ${JSON.stringify(y)};
			temp.playerNewDirection = ${JSON.stringify(direction)};
			return true;
		})()`,
	);
	await waitForStateWithTicks(cdp, async () => {
		const state = await appState(cdp);
		return state.sceneName === "Scene_Map" &&
			state.mapId === mapId &&
			state.player?.x === x &&
			state.player?.y === y
			? state
			: null;
	}, `Map NPC setup did not transfer to map ${mapId}`);
	await injectKeyWithTicks(cdp, "Enter", 1, 3);
	return waitForStateWithTicks(cdp, async () => {
		const state = await appState(cdp);
		return state.sceneName === "Scene_Event" && state.sceneNpcId === npcId
			? state
			: null;
	}, `Real map NPC ${npcId} did not open Scene_Event`);
}

async function openRealMapScriptedNpcEvent(cdp, { mapId, npcId }) {
	const stand = await evaluate(
		cdp,
		`(() => {
			const temp = globalThis.__game_temp;
			const map = globalThis.__game_map;
			const player = globalThis.__game_player;
			const scene = globalThis.__scene_registry?.$scene;
			if (!temp || !map || !player) throw new Error("map runtime is not initialized");
			if (scene?.sceneName !== "Scene_Map") throw new Error("scripted NPC trigger requires Scene_Map");
			map.setup(${JSON.stringify(mapId)});
			const pattern = "Scene_Event.new(0,${String(npcId)})";
			const events = map?.events?.values ? [...map.events.values()] : [];
			const target = events.find((event) =>
				event.list?.some?.((command) =>
					command.parameters?.some?.((parameter) => String(parameter).includes(pattern))
				)
			);
			if (!target) throw new Error("scripted NPC event ${String(npcId)} was not found on map ${String(mapId)}");
			const eventAt = (candidate) => events.some((event) =>
				event !== target &&
				event.x === candidate.x &&
				event.y === candidate.y
			);
			const stand = [
					{ x: target.x, y: target.y + 1, direction: 8 },
					{ x: target.x, y: target.y - 1, direction: 2 },
					{ x: target.x + 1, y: target.y, direction: 4 },
					{ x: target.x - 1, y: target.y, direction: 6 },
				].filter((candidate) =>
					map.valid(candidate.x, candidate.y) &&
					!eventAt(candidate)
				)[0] ?? (
					target.overTrigger?.()
						? {
								x: target.x,
								y: target.y,
								direction: target.direction ?? 2,
								sameTile: true,
							}
						: null
				);
			if (!stand) throw new Error("scripted NPC event ${String(npcId)} has no trigger tile");
			temp.playerTransferring = true;
			temp.playerNewMapId = ${JSON.stringify(mapId)};
			temp.playerNewX = stand.x;
			temp.playerNewY = stand.y;
			temp.playerNewDirection = stand.direction;
			scene._handleTransfer?.();
			if (temp.playerTransferring) {
				player.performTransfer?.();
				temp.playerTransferring = false;
			}
			player.moveto(stand.x, stand.y);
			player.direction = stand.direction;
			globalThis.__game_system?.mapInterpreter?.clear?.();
			const started = stand.sameTile === true
				? player.checkEventTriggerHere?.([0])
				: player.checkEventTriggerThere?.([0, 1, 2]);
			if (!started) {
				player.checkEventTriggerHere?.([0]);
				player.checkEventTriggerThere?.([0, 1, 2]);
			}
			return stand;
		})()`,
	);
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const opened = await waitForStateWithTicks(cdp, async () => {
			const state = await appState(cdp);
			return state.sceneName === "Scene_Event" && state.sceneNpcId === npcId
				? state
				: null;
		}, `Scripted NPC ${npcId} did not open Scene_Event`, 3000).catch(() => null);
		if (opened) {
			return opened;
		}
		await evaluate(
			cdp,
			`(() => {
				const map = globalThis.__game_map;
				const player = globalThis.__game_player;
				if (!player) return false;
				if (map?.mapId !== ${JSON.stringify(mapId)}) map?.setup?.(${JSON.stringify(mapId)});
				player.moveto(${JSON.stringify(stand.x)}, ${JSON.stringify(stand.y)});
				player.direction = ${JSON.stringify(stand.direction)};
				globalThis.__game_system?.mapInterpreter?.clear?.();
				player.checkEventTriggerHere?.([0]);
				player.checkEventTriggerThere?.([0, 1, 2]);
				return true;
			})()`,
		);
		const triggered = await waitForStateWithTicks(cdp, async () => {
			const state = await appState(cdp);
			return state.sceneName === "Scene_Event" && state.sceneNpcId === npcId
				? state
				: null;
		}, `Scripted NPC ${npcId} did not open Scene_Event through player trigger`, 3000).catch(() => null);
		if (triggered) {
			return triggered;
		}
	}
	const diagnostic = await evaluate(
		cdp,
		`(() => {
			const map = globalThis.__game_map;
			const player = globalThis.__game_player;
			const temp = globalThis.__game_temp;
			const scene = globalThis.__scene_registry?.$scene;
			const events = map?.events?.values ? [...map.events.values()] : [];
			const event = events.find((entry) =>
				entry.list?.some?.((command) =>
					command.parameters?.some?.((parameter) =>
						String(parameter).includes("Scene_Event.new(0,${String(npcId)})")
					)
				)
			);
			return {
				sceneName: scene?.sceneName ?? null,
				mapId: map?.mapId ?? null,
				player: player
					? { x: player.x, y: player.y, direction: player.direction }
					: null,
				event: event
					? {
							id: event.id,
							x: event.x,
							y: event.y,
							trigger: event.trigger,
							starting: event.starting,
							tileId: event.tileId,
							characterName: event.characterName,
							through: event.through,
							overTrigger: event.overTrigger?.(),
						}
					: null,
				temp: temp
					? {
							eventCalling: temp.eventCalling,
							eventType: temp.eventType,
							eventId: temp.eventId,
							eventNumber: temp.eventNumber,
						}
					: null,
				interpreterRunning: globalThis.__game_system?.mapInterpreter?.running?.() ?? null,
			};
		})()`,
	);
	throw new Error(`Scripted NPC ${npcId} did not open Scene_Event: ${JSON.stringify(diagnostic)}`);
}

async function openAnyRealMapScriptedNpcEvent(cdp, npcId) {
	const mapId = await evaluate(
		cdp,
		`(() => {
			const map = globalThis.__game_map;
			if (!map?.setup) throw new Error("game map is not initialized");
			const originalMapId = Number(map.mapId ?? 0);
			const pattern = "Scene_Event.new(0,${String(npcId)})";
			for (let mapId = 1; mapId <= 200; mapId += 1) {
				try {
					map.setup(mapId);
				} catch {
					continue;
				}
				const events = map?.events?.values ? [...map.events.values()] : [];
				if (events.some((event) =>
					event.list?.some?.((command) =>
						command.parameters?.some?.((parameter) => String(parameter).includes(pattern))
					)
				)) {
					return mapId;
				}
			}
			if (originalMapId > 0) {
				map.setup(originalMapId);
			}
			throw new Error("scripted NPC event ${String(npcId)} was not found on any exported map");
		})()`,
	);
	return openRealMapScriptedNpcEvent(cdp, { mapId, npcId });
}

async function tickFrames(cdp, count = 1) {
	const ticked = await evaluate(
		cdp,
		`(() => {
			const registry = globalThis.__scene_registry;
			if (!registry?.tick) return false;
			for (let i = 0; i < ${JSON.stringify(count)}; i += 1) registry.tick();
			return true;
		})()`,
	);
	assert(ticked === true, "Scene registry tick helper is not available");
}

async function injectKeyWithTicks(cdp, code, ticksWhileDown = 1, ticksAfterUp = 2) {
	const injected = await evaluate(
		cdp,
		`(() => {
			const input = globalThis.__input;
			const registry = globalThis.__scene_registry;
			if (!input?.injectKeyDown || !input?.injectKeyUp || !registry?.tick) {
				return false;
			}
			input.clear?.();
			input.injectKeyDown(${JSON.stringify(code)});
			for (let i = 0; i < ${JSON.stringify(ticksWhileDown)}; i += 1) registry.tick();
			input.injectKeyUp(${JSON.stringify(code)});
			for (let i = 0; i < ${JSON.stringify(ticksAfterUp)}; i += 1) registry.tick();
			return true;
		})()`,
	);
	assert(injected === true, "Input injection helper is not available");
}

async function confirmMenuIndex(cdp, index) {
	for (let i = 0; i < index; i++) {
		await press(cdp, "ArrowDown");
	}
	await press(cdp, "Enter");
}

async function press(cdp, keyName) {
	const def = keyDefs[keyName];
	assert(def, `Unknown key ${keyName}`);
	const params = {
		key: def.key,
		code: def.code,
		windowsVirtualKeyCode: def.vk,
		nativeVirtualKeyCode: def.vk,
	};
	await cdp.send("Input.dispatchKeyEvent", {
		...params,
		type: "keyDown",
		text: def.text ?? "",
		unmodifiedText: def.text ?? "",
	});
	await delay(90);
	await cdp.send("Input.dispatchKeyEvent", {
		...params,
		type: "keyUp",
	});
	await delay(140);
}

async function screenshot(cdp, name) {
	const result = await cdp.send("Page.captureScreenshot", {
		format: "png",
		fromSurface: true,
	});
	const file = path.join(outputDir, `${name}.png`);
	writeFileSync(file, Buffer.from(result.data, "base64"));
	return file;
}

async function run() {
	mkdirSync(outputDir, { recursive: true });
	const chrome = await startChrome();
	const cdp = await connectPage(chrome.port);
	const errors = [];
	const warnings = [];

	cdp.on("Runtime.exceptionThrown", (params) => {
		errors.push(params.exceptionDetails?.exception?.description ?? params);
	});
	cdp.on("Runtime.consoleAPICalled", (params) => {
		const text = (params.args ?? []).map(describeRemote).join(" ");
		if (params.type === "error") {
			errors.push(`console.error: ${text}`);
		} else if (params.type === "warning") {
			warnings.push(`console.warn: ${text}`);
		}
	});
	cdp.on("Log.entryAdded", (params) => {
		if (params.entry?.level === "error") {
			const url = params.entry.url ? ` (${params.entry.url})` : "";
			errors.push(`log.error: ${params.entry.text}${url}`);
		}
	});

	try {
		await cdp.send("Page.enable");
		await cdp.send("Runtime.enable");
		await cdp.send("Log.enable");
		await cdp.send("Page.bringToFront");
		await cdp.send("Page.navigate", { url: targetUrl });
		await waitFor(
			() => evaluate(cdp, "document.querySelectorAll('canvas').length > 0"),
			"Canvas did not appear",
			15000,
		);
		await delay(800);
		await screenshot(cdp, "01-title");
		let state = await appState(cdp);
		assert(state.canvasCount > 0, "Title screen did not render a canvas");

		await press(cdp, "Enter");
		await delay(500);
		await screenshot(cdp, "02-begin");
		await press(cdp, "Enter");
		await delay(500);
		await screenshot(cdp, "03-create");

		for (const key of ["KeyH", "KeyE", "KeyR", "KeyO"]) {
			await press(cdp, key);
		}
		for (let i = 0; i < 5; i++) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.actorCount === 1 && next.mapId > 0 ? next : null;
		}, "Create flow did not enter the map");
		assert(state.actorName === "HERO", `Unexpected actor name: ${state.actorName}`);
		await screenshot(cdp, "04-map");

		state = await openRealMapNpcEvent(cdp, {
			mapId: 8,
			x: 9,
			y: 7,
			direction: 8,
			npcId: 1,
		});
		assert(state.sceneNpcId === 1, "Real map inspect smoke opened the wrong NPC");
		await screenshot(cdp, "04v-real-map-npc-menu");
		await confirmMenuIndex(cdp, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.statusText ?? "").includes("潘小莲看起来约30多岁") &&
				String(next.statusText ?? "").includes("武艺看起来不足挂齿") &&
				String(next.statusText ?? "").includes("出手似乎极轻")
				? next
				: null;
		}, "Real map NPC inspect did not show Ruby status text");
		await screenshot(cdp, "04w-real-map-npc-status");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Real map NPC inspect did not return to the map");

		await openRealMapNpcEvent(cdp, {
			mapId: 8,
			x: 9,
			y: 7,
			direction: 8,
			npcId: 1,
		});
		await confirmMenuIndex(cdp, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Shop" &&
				next.shopBuySelected?.id === 7
				? next
				: null;
		}, "Real map NPC trade did not open merchant shop");
		await screenshot(cdp, "04x-real-map-npc-shop");
		await injectKeyWithTicks(cdp, "Escape", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Real map NPC shop did not return to the map");

		await openRealMapNpcEvent(cdp, {
			mapId: 8,
			x: 9,
			y: 7,
			direction: 8,
			npcId: 1,
		});
		await confirmMenuIndex(cdp, 2);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Real map NPC battle did not open",
		);
		assert(state.battleEnemyIds.includes(1), "Real map NPC battle did not include enemy 1");
		assert(state.battleEnemyNames.includes("潘小莲"), "Real map NPC battle did not use NPC enemy data");
		await screenshot(cdp, "04y-real-map-npc-battle");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("real map NPC battle troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		await waitForSceneWithTicks(cdp, "Scene_Map", "Real map NPC battle did not return to the map");

		await callGameEvent(cdp, 1, 2, 2);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.item2Count === 2 &&
				String(next.helpText ?? "").includes("包子")
				? next
				: null;
		}, "Non-NPC item pickup event did not add item 2");
		await screenshot(cdp, "04b-non-npc-item-pickup");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Non-NPC item pickup did not return to the map");

		await callGameEvent(cdp, 2, 2, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.weapon2Count === 1 &&
				String(next.helpText ?? "").includes("匕首")
				? next
				: null;
		}, "Non-NPC weapon pickup event did not add weapon 2");
		await screenshot(cdp, "04c-non-npc-weapon-pickup");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Non-NPC weapon pickup did not return to the map");

		await callGameEvent(cdp, 3, 3, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.armor3Count === 1 &&
				String(next.helpText ?? "").includes("绿牡丹")
				? next
				: null;
		}, "Non-NPC armor pickup event did not add armor 3");
		await screenshot(cdp, "04d-non-npc-armor-pickup");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Non-NPC armor pickup did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.gainHp(-actor.hp + 10);
				return true;
			})()`,
		);
		await callGameEvent(cdp, 5, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.actorHp === next.actorMaxhp &&
				String(next.helpText ?? "").includes("井水")
				? next
				: null;
		}, "Non-NPC drink water event did not recover HP");
		await screenshot(cdp, "04e-non-npc-drink-water");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Non-NPC drink water did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.dance = 0;
				actor.ball = 0;
				return true;
			})()`,
		);
		await callGameEvent(cdp, 6, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 10 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("山顶")
				? next
				: null;
		}, "Non-NPC game hall event did not show the entry prompt");
		await screenshot(cdp, "04e2-non-npc-game-hall-entry");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 10 &&
				next.gameWindowVisible === true &&
				String(next.helpText ?? "").includes("游戏厅")
				? next
				: null;
		}, "Non-NPC game hall event did not show the game choices");
		await screenshot(cdp, "04e3-non-npc-game-hall-choice");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Dance",
			"Non-NPC game hall did not open Scene_Dance",
		);
		await screenshot(cdp, "04e4-non-npc-dance-start");
		const danceKey = {
			1: "ArrowUp",
			2: "ArrowLeft",
			3: "ArrowDown",
			4: "ArrowRight",
		}[state.miniGameDirection] ?? "ArrowUp";
		await injectKeyWithTicks(cdp, danceKey, 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Dance" &&
				next.miniGameScore === 3 &&
				next.actorDance === 3
				? next
				: null;
		}, "Scene_Dance did not score a correct direction input");
		await screenshot(cdp, "04e5-non-npc-dance-score");
		await injectKeyWithTicks(cdp, "Escape", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Scene_Dance did not return to the map on cancel");

		await callGameEvent(cdp, 6, 0, 1);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 10 &&
				next.gameWindowVisible === true
				? next
				: null;
		}, "Non-NPC game hall did not show choices for throw-ball");
		await injectKeyWithTicks(cdp, "ArrowRight", 1, 2);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_ThrowBall",
			"Non-NPC game hall did not open Scene_ThrowBall",
		);
		await screenshot(cdp, "04e6-non-npc-throw-ball-start");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (scene?.sceneName !== "Scene_ThrowBall") {
					throw new Error("throw-ball scene is not active");
				}
				scene._step = 2;
				scene._ball1X = 119;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_ThrowBall" &&
				next.miniGameScore === 10 &&
				next.actorBall === 10
				? next
				: null;
		}, "Scene_ThrowBall did not score a successful throw");
		await screenshot(cdp, "04e7-non-npc-throw-ball-score");
		await injectKeyWithTicks(cdp, "Escape", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Scene_ThrowBall did not return to the map on cancel");

		await callGameEvent(cdp, 6, 0, 1);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 10 &&
				next.gameWindowVisible === true
				? next
				: null;
		}, "Non-NPC game hall did not show choices for abandon");
		await injectKeyWithTicks(cdp, "ArrowRight", 1, 2);
		await injectKeyWithTicks(cdp, "ArrowRight", 1, 2);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC game hall abandon did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.hp = actor.maxhp;
				actor.equip?.(1, { id: 31, name: "钓竿" });
				globalThis.__game_party.gainArmor(31, 1);
				globalThis.__game_party.gainItem(18, 1);
				return true;
			})()`,
		);
		const hpBeforeFish = (await appState(cdp)).actorHp;
		await callGameEvent(cdp, 4, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 7 &&
				next.actorHp === hpBeforeFish - 40 &&
				String(next.helpText ?? "").includes("开始钓鱼")
				? next
				: null;
		}, "Non-NPC fishing event did not start");
		await screenshot(cdp, "04f-non-npc-fishing-start");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (scene?.sceneName !== "Scene_Event") {
					throw new Error("fishing Scene_Event is not active");
				}
				scene._fishStep = 1;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("有了")
				? next
				: null;
		}, "Non-NPC fishing event did not hook a fish");
		await screenshot(cdp, "04g-non-npc-fishing-hooked");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.item17Count === 1 &&
				String(next.helpText ?? "").includes("鱼放进鱼篓")
				? next
				: null;
		}, "Non-NPC fishing event did not add fish");
		await screenshot(cdp, "04h-non-npc-fishing-success");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC fishing did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.hp = actor.maxhp;
				globalThis.__game_task.freeWork = 2;
				return true;
			})()`,
		);
		const freeWorkBefore = await appState(cdp);
		await callGameEvent(cdp, 7, 2, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 8 &&
				next.taskFreeWork === 0 &&
				next.actorHp === freeWorkBefore.actorMaxhp - 40 &&
				next.actorExp >= freeWorkBefore.actorExp + 20 &&
				next.pot >= freeWorkBefore.pot + 10 &&
				next.gold >= freeWorkBefore.gold + 50 &&
				String(next.helpText ?? "").includes("挑水")
				? next
				: null;
		}, "Non-NPC free work event did not apply reward");
		await screenshot(cdp, "04i-non-npc-free-work");
		for (let i = 0; i < 6; i += 1) {
			await injectKeyWithTicks(cdp, "Enter", 1, 3);
		}
		await waitForScene(cdp, "Scene_Map", "Non-NPC free work did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_task.wantedPlace = 3;
				globalThis.__game_task.wantedName = "赵梅";
				return true;
			})()`,
		);
		await callGameEvent(cdp, 9, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("赵梅") &&
				String(next.helpText ?? "").includes("出没地点")
				? next
				: null;
		}, "Non-NPC wanted board did not show wanted data");
		await screenshot(cdp, "04j-non-npc-wanted-board");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC wanted board did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.gainItem(16, 1);
				globalThis.__game_task.wantedTime = 20000;
				globalThis.__game_task.stoneTime = 30000;
				return true;
			})()`,
		);
		await callGameEvent(cdp, 11, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.item16Count === 0 &&
				next.taskWantedTime === 9200 &&
				next.taskStoneTime === 19200 &&
				String(next.helpText ?? "").includes("ZZZ")
				? next
				: null;
		}, "Non-NPC drink wine event did not consume wine and update timers");
		await screenshot(cdp, "04k-non-npc-drink-wine");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC drink wine did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_temp.eventCalling = true;
				globalThis.__game_temp.eventType = 13;
				globalThis.__game_temp.eventId = 59;
				globalThis.__game_temp.eventNumber = 0;
				return true;
			})()`,
		);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.mapId === 59 &&
				next.player?.x === 16 &&
				next.player?.y === 7
				? next
				: null;
		}, "Non-NPC tan transfer event did not move to map 59");
		await screenshot(cdp, "04l-non-npc-tan-transfer");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.morals = 160;
				return true;
			})()`,
		);
		await callGameEvent(cdp, 8, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 8 &&
				String(next.helpText ?? "").includes("没想到吧")
				? next
				: null;
		}, "Non-NPC boss event did not start high-morals boss dialogue");
		await screenshot(cdp, "04m-non-npc-boss-dialogue");
		for (let i = 0; i < 6; i += 1) {
			await injectKeyWithTicks(cdp, "Enter", 1, 3);
		}
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Non-NPC boss event did not open Scene_Battle",
		);
		assert(state.bossBattle === true, "Non-NPC boss event did not set bossBattle");
		assert(
			state.battleEnemyIds.includes(196),
			"Non-NPC boss battle did not include enemy 196",
		);
		await screenshot(cdp, "04n-non-npc-boss-battle");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("boss battle troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Scroll" &&
				next.toEnd === 3 &&
				next.endingId === 3
				? next
				: null;
		}, "Non-NPC boss battle did not open the high-morals ending scroll");
		await screenshot(cdp, "04n2-non-npc-boss-ending");

		await cdp.send("Page.reload", { ignoreCache: true });
		await waitFor(
			() => evaluate(cdp, "document.querySelectorAll('canvas').length > 0"),
			"Canvas did not reappear after boss ending reload",
			15000,
		);
		await delay(800);
		await press(cdp, "Enter");
		await delay(500);
		await press(cdp, "Enter");
		await delay(500);
		for (const key of ["KeyH", "KeyE", "KeyR", "KeyO"]) {
			await press(cdp, key);
		}
		for (let i = 0; i < 5; i++) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.actorCount === 1 && next.mapId > 0 ? next : null;
		}, "Create flow after boss ending reload did not enter the map");
		await screenshot(cdp, "04n3-map-after-boss-ending-reload");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.gainWeapon(5, 1);
				return true;
			})()`,
		);
		await callGameEvent(cdp, 10, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 9 &&
				next.weapon5Count === 1 &&
				String(next.helpText ?? "").includes("上吊自杀")
				? next
				: null;
		}, "Non-NPC suicide event did not start with rope");
		await screenshot(cdp, "04o-non-npc-suicide-text");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 9 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("永远删除")
				? next
				: null;
		}, "Non-NPC suicide event did not show the destructive confirmation");
		await screenshot(cdp, "04p-non-npc-suicide-confirm");
		await injectKeyWithTicks(cdp, "Escape", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC suicide cancel did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.haveNewHome = true;
				actor.roomLevel = 2;
				return true;
			})()`,
		);
		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_temp.eventCalling = true;
				globalThis.__game_temp.eventType = 16;
				globalThis.__game_temp.eventId = 0;
				globalThis.__game_temp.eventNumber = 1;
				return true;
			})()`,
		);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.mapId === 68 &&
				next.player?.x === 10 &&
				next.player?.y === 12 &&
				next.haveNewHome === true &&
				next.roomLevel === 2
				? next
				: null;
		}, "Non-NPC home transfer event did not enter the level 2 house");
		await screenshot(cdp, "04q-non-npc-home-transfer");

		await evaluate(
			cdp,
			`(() => {
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor.haveNewHome = true;
					actor.roomLevel = 1;
				}
				return true;
			})()`,
		);
		await callGameEvent(cdp, 15, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 12 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("桃花源山")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not show the climb prompt");
		await screenshot(cdp, "04q2-non-npc-new-home-entry");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 8 &&
				String(next.helpText ?? "").includes("山顶")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not reach the mountain top text");
		await screenshot(cdp, "04q3-non-npc-new-home-top");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("脚印")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not show the walking text");
		await screenshot(cdp, "04q4-non-npc-new-home-walk");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("山谷")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not show the valley text");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("老管家")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not show the butler text");
		await screenshot(cdp, "04q5-non-npc-new-home-welcome");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("预备茶")
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not finish the butler text");
		await screenshot(cdp, "04q5b-non-npc-new-home-welcome-finish");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.mapId === 57 &&
				next.player?.x === 9 &&
				next.player?.y === 13
				? next
				: null;
		}, "Non-NPC Peach Blossom Valley event did not return to the home valley");
		await screenshot(cdp, "04q6-non-npc-new-home-map");

		await evaluate(
			cdp,
			`(() => {
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor.haveNewHome = false;
					actor.roomLevel = 0;
				}
				return true;
			})()`,
		);
		await callGameEvent(cdp, 15, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 12 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("桃花源山")
				? next
				: null;
		}, "Non-NPC first Peach Blossom Valley event did not show the climb prompt");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (scene?.sceneName !== "Scene_Event") {
					throw new Error("Peach Blossom Valley Scene_Event is not active");
				}
				const rolls = [
					0.99,
					0.5, 0.5,
					0.5, 0.5,
					0.5, 0.5,
					0.5, 0.5,
					0.5, 0.5,
				];
				scene._rng = () => rolls.length > 0 ? rolls.shift() : 0.5;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 8 &&
				String(next.helpText ?? "").includes("山顶")
				? next
				: null;
		}, "Non-NPC first Peach Blossom Valley event did not reach the mountain top");
		await screenshot(cdp, "04q7-non-npc-first-new-home-top");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 13 &&
				next.stepWindowVisible === true &&
				String(next.helpText ?? "").includes("出口")
				? next
				: null;
		}, "Non-NPC first Peach Blossom Valley event did not show direction choices");
		await screenshot(cdp, "04q8-non-npc-first-new-home-direction");
		for (let step = 0; step < 5; step += 1) {
			await injectKeyWithTicks(cdp, "Enter", 1, 3);
			if (step < 4) {
				state = await waitFor(async () => {
					const next = await appState(cdp);
					return next.sceneName === "Scene_Event" &&
						String(next.helpText ?? "").includes("脚印")
						? next
						: null;
				}, `Non-NPC first Peach Blossom Valley step ${step + 1} did not advance`);
				if (step === 0) {
					await screenshot(cdp, "04q9-non-npc-first-new-home-step");
				}
				await injectKeyWithTicks(cdp, "Enter", 1, 3);
				await waitFor(async () => {
					const next = await appState(cdp);
					return next.sceneName === "Scene_Event" &&
						next.talkStep === 13 &&
						next.stepWindowVisible === true
						? next
						: null;
				}, `Non-NPC first Peach Blossom Valley direction menu ${step + 2} did not return`);
			}
		}
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("山谷")
				? next
				: null;
		}, "Non-NPC first Peach Blossom Valley event did not find the valley");
		await screenshot(cdp, "04q10-non-npc-first-new-home-valley");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				String(next.helpText ?? "").includes("兔崽子")
				? next
				: null;
		}, "Non-NPC first Peach Blossom Valley event did not show the mountain king text");
		await screenshot(cdp, "04q11-non-npc-first-new-home-king");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Non-NPC first Peach Blossom Valley event did not start the mountain king battle",
		);
		assert(
			state.battleEnemyIds.includes(162),
			"Mountain king battle did not include enemy 162",
		);
		await screenshot(cdp, "04q12-non-npc-first-new-home-battle");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("mountain king troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Battle" &&
				next.battlePhase === "reward" &&
				next.haveNewHome === true &&
				next.roomLevel === 1 &&
				String(next.helpText ?? "").includes("山大王跪地求饶")
				? next
				: null;
		}, "Mountain king victory did not grant Peach Blossom Valley");
		await screenshot(cdp, "04q13-non-npc-first-new-home-reward");
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		await waitForScene(cdp, "Scene_Map", "Mountain king reward did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor.swordType = -1;
					actor.inputName = false;
				}
				return true;
			})()`,
		);
		await callGameEvent(cdp, 14, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 11 &&
				next.swordWindowVisible === true &&
				String(next.helpText ?? "").includes("铸剑谷")
				? next
				: null;
		}, "Non-NPC make sword event did not show the weapon type menu");
		await screenshot(cdp, "04r-non-npc-make-sword-type");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.swordType === 0 &&
				next.inputName === true &&
				String(next.helpText ?? "").includes("正在铸造")
				? next
				: null;
		}, "Non-NPC make sword event did not save the selected weapon type");
		await screenshot(cdp, "04s-non-npc-make-sword-making");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Non-NPC make sword event did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor._exp = 300000;
					actor.swordType = 0;
					actor.inputName = false;
					actor.swordName = "青锋";
					actor.swordTimes = 1;
					actor.sword1 = 0;
				}
				globalThis.__game_party.loseGold(9999999);
				globalThis.__game_party.gainGold(150000);
				return true;
			})()`,
		);
		await callGameEvent(cdp, 14, 0, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 11 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("青锋") &&
				String(next.helpText ?? "").includes("经验：")
				? next
				: null;
		}, "Non-NPC reforge event did not show the custom sword status");
		await screenshot(cdp, "04t-non-npc-reforge-status");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.confirmWindowVisible === true &&
				next.gold === 0 &&
				next.sword1 > 0 &&
				String(next.helpText ?? "").includes("铸造成功")
				? next
				: null;
		}, "Non-NPC reforge event did not complete and ask about renaming");
		await screenshot(cdp, "04u-non-npc-reforge-rename");
		await injectKeyWithTicks(cdp, "ArrowRight", 1, 2);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForScene(cdp, "Scene_Map", "Non-NPC reforge no-rename did not return to the map");
		assert(state.swordTimes === 2, "Non-NPC reforge no-rename did not increase swordTimes");
		assert(state.weapon31Count === 1, "Non-NPC reforge no-rename did not keep the custom weapon");

		await evaluate(
			cdp,
			`(() => {
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor._exp = 300000;
					actor.swordType = 0;
					actor.inputName = false;
					actor.swordName = "青锋";
					actor.swordTimes = 1;
					actor.sword1 = 0;
					actor.sword2 = 0;
					actor.sword3 = 0;
				}
				globalThis.__game_party.loseWeapon(31, 99);
				globalThis.__game_party.loseGold(9999999);
				globalThis.__game_party.gainGold(150000);
				return true;
			})()`,
		);
		await callGameEvent(cdp, 14, 0, 1);
		await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 11 &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("青锋")
				? next
				: null;
		}, "Non-NPC reforge rename event did not show the custom sword status");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.confirmWindowVisible === true &&
				String(next.helpText ?? "").includes("铸造成功")
				? next
				: null;
		}, "Non-NPC reforge rename event did not ask about renaming");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.nameWindowVisible === true &&
				String(next.helpText ?? "").includes("自制武器名称")
				? next
				: null;
		}, "Non-NPC reforge rename event did not open the name input window");
		await screenshot(cdp, "04u2-non-npc-reforge-name-input");
		for (const key of ["KeyH", "KeyE", "KeyR", "KeyO"]) {
			await injectKeyWithTicks(cdp, key, 1, 2);
		}
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.nameWindowCommands?.[0] === "名称：HERO"
				? next
				: null;
		}, "Non-NPC reforge rename event did not capture the custom sword name");
		await screenshot(cdp, "04u3-non-npc-reforge-name-typed");
		await injectKeyWithTicks(cdp, "ArrowDown", 1, 2);
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForScene(cdp, "Scene_Map", "Non-NPC reforge rename did not return to the map");
		assert(state.swordTimes === 2, "Non-NPC reforge rename did not increase swordTimes");
		assert(state.inputName === false, "Non-NPC reforge rename did not clear inputName");
		assert(state.weapon31Count === 1, "Non-NPC reforge rename did not add the custom weapon");
		assert(state.swordName === "HERO", "Non-NPC reforge rename did not save the custom sword name");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				actor?.equipByType?.("armor", null);
				const actors = [
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter((entry, index, list) => entry && list.indexOf(entry) === index);
				for (const actor of actors) {
					actor.haveNewHome = false;
					actor.roomLevel = 0;
					actor.swordType = -1;
					actor.inputName = false;
					actor.swordName = "";
					actor.swordTimes = 0;
					actor.sword1 = 0;
					actor.sword2 = 0;
					actor.sword3 = 0;
				}
				globalThis.__game_party.loseGold(18000);
				globalThis.__game_party.loseGold(50);
				globalThis.__game_party.loseItem(17, 99);
				globalThis.__game_party.loseItem(18, 99);
				globalThis.__game_party.loseWeapon(5, 99);
				globalThis.__game_party.loseWeapon(31, 99);
				globalThis.__game_party.loseArmor(31, 99);
				globalThis.__game_task.clearWanted?.(globalThis.__game_temp);
				globalThis.__game_task.wantedTime = -1000;
				globalThis.__game_task.stoneTime = -1000;
				globalThis.__game_temp.bossBattle = false;
				return true;
			})()`,
		);

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.gainGold(100);
				globalThis.__game_temp.shopGoods = [[1, 1]];
				globalThis.__game_temp.shopCalling = true;
				return true;
			})()`,
		);
		await delay(800);
		await screenshot(cdp, "05-shop");
		await press(cdp, "Enter");
		await delay(300);
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.item1Count === 1 && next.gold === 70 ? next : null;
		}, "Shop flow did not buy item 1");
		await screenshot(cdp, "06-shop-bought");
		await press(cdp, "Escape");
		await waitForScene(cdp, "Scene_Map", "Shop did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.gainItem(6, 2);
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 6, npcId: 2 });
		await screenshot(cdp, "09-scene-event-talk");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.talkStep === 1
				? next
				: null;
		}, "Scene_Event talk command did not show NPC chatter");
		await screenshot(cdp, "10-scene-event-talk-text");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.talkStep === 2
				? next
				: null;
		}, "Scene_Event hidden quest prompt did not open");
		await screenshot(cdp, "11-scene-event-quest-prompt");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.item6Count === 0 &&
				next.armor2Count === 1
				? next
				: null;
		}, "Scene_Event hidden quest exchange did not update inventory");
		await screenshot(cdp, "12-scene-event-quest-complete");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event hidden quest did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_task.findType = 1;
				globalThis.__game_task.findId = 1;
				globalThis.__game_task.findName = "烤鸡腿";
				globalThis.__game_task.findReward = 123;
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 11, npcId: 10 });
		await screenshot(cdp, "13-scene-event-find-task");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.talkStep === 4
				? next
				: null;
		}, "Scene_Event old woman find-task prompt did not open");
		await screenshot(cdp, "14-scene-event-find-task-prompt");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.item1Count === 0 &&
				next.taskFindId === 0 &&
				next.taskFindType === 0 &&
				next.taskGuReward === 123 &&
				next.taskFinishFlag === true
				? next
				: null;
		}, "Scene_Event old woman find-task confirmation did not complete");
		await screenshot(cdp, "15-scene-event-find-task-complete");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event old woman find task did not return to the map");

		await openRealMapScriptedNpcEvent(cdp, { mapId: 9, npcId: 31 });
		await screenshot(cdp, "16-scene-event-gu-yanwu");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.taskFinishFlag === false &&
				((next.actorExp ?? 0) > 0 || (next.pot ?? 0) > 0)
				? next
				: null;
		}, "Scene_Event Gu Yanwu reward did not clear task reward state");
		await screenshot(cdp, "17-scene-event-gu-yanwu-reward");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event Gu Yanwu reward did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_task.findType = 1;
				globalThis.__game_task.findId = 1;
				globalThis.__game_task.findName = "烤鸡腿";
				globalThis.__game_task.findTime = -1300;
				globalThis.__game_task.findReward = 77;
				globalThis.__game_task.finishFlag = false;
				globalThis.__game_party.gainItem(1, 1);
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 11, npcId: 10 });
		await screenshot(cdp, "17b-scene-event-expired-find-task");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.talkStep === 4
				? next
				: null;
		}, "Scene_Event expired find-task prompt did not open");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.taskGuReward === 0 &&
				next.taskFinishFlag === true &&
				next.item1Count === 0
				? next
				: null;
		}, "Scene_Event expired find task did not clear the reward");
		await screenshot(cdp, "17c-scene-event-expired-find-task-complete");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event expired find task did not return to the map");
		await openRealMapScriptedNpcEvent(cdp, { mapId: 9, npcId: 31 });
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.taskFinishFlag === false &&
				String(next.helpText ?? "").includes("0 点")
				? next
				: null;
		}, "Scene_Event expired Gu Yanwu reward did not show zero reward text");
		await screenshot(cdp, "17d-scene-event-expired-gu-yanwu-reward");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event expired Gu Yanwu reward did not return to the map");

		await openRealMapScriptedNpcEvent(cdp, { mapId: 10, npcId: 3 });
		await screenshot(cdp, "17e-scene-event-catcher");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.taskWantedPlace > 0 &&
				next.taskWantedName &&
				next.badmanPlace === next.taskWantedPlace &&
				next.badmanName === next.taskWantedName
				? next
				: null;
		}, "Scene_Event catcher did not assign a wanted badman task");
		await screenshot(cdp, "17f-scene-event-catcher-wanted");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event catcher did not return to the map");

		const wantedBeforeBattle = await appState(cdp);
		await evaluate(
			cdp,
			`(() => {
				const registry = globalThis.__scene_registry;
				const task = globalThis.__game_task;
				const temp = globalThis.__game_temp;
				const map = globalThis.__game_map;
				const player = globalThis.__game_player;
				if (!registry?.tick || !task?.wantedPlace || !temp?.badMan || !map || !player) {
					throw new Error("wanted badman runtime state is not initialized");
				}
				map.setup(task.wantedPlace);
				const badMan = temp.badMan;
				const events = map?.events?.values ? [...map.events.values()] : [];
				const badManEvent = events.find((event) =>
					event._eventData?.name === badMan.name ||
					(
						event.x === badMan.x &&
						event.y === badMan.y &&
						event.characterName === badMan.pages?.[0]?.graphic?.character_name
					)
				) ?? badMan;
				const candidates = [
					{ x: badManEvent.x, y: badManEvent.y + 1, direction: 8 },
					{ x: badManEvent.x, y: badManEvent.y - 1, direction: 2 },
					{ x: badManEvent.x + 1, y: badManEvent.y, direction: 4 },
					{ x: badManEvent.x - 1, y: badManEvent.y, direction: 6 },
				];
				const stand = candidates.find((candidate) =>
					map.valid(candidate.x, candidate.y) &&
					map.passable(candidate.x, candidate.y, 0) &&
					!events.some((event) =>
						event !== badManEvent &&
						event.x === candidate.x &&
						event.y === candidate.y &&
						event.characterName !== ""
					)
				) ?? { x: badManEvent.x, y: badManEvent.y, direction: 2 };
				temp.playerTransferring = true;
				temp.playerNewMapId = task.wantedPlace;
				temp.playerNewX = stand.x;
				temp.playerNewY = stand.y;
				temp.playerNewDirection = stand.direction;
				return true;
			})()`,
		);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.mapId === next.taskWantedPlace &&
				next.badmanEventOnMap === true
				? next
				: null;
		}, "Wanted badman map event was not injected on the target map");
		await screenshot(cdp, "17g-wanted-badman-map-event");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Event",
			"Wanted badman map event did not open Scene_Event",
		);
		assert(state.sceneNpcId === 198, "Wanted badman event did not open NPC 198");
		await screenshot(cdp, "17h-wanted-badman-scene-event");
		await confirmMenuIndex(cdp, 2);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Wanted badman battle did not open",
		);
		assert(
			state.battleEnemyIds.includes(198),
			"Wanted badman battle did not include enemy 198",
		);
		assert(
			state.battleEnemyNames.includes(wantedBeforeBattle.taskWantedName),
			"Wanted badman battle did not use generated enemy data",
		);
		await screenshot(cdp, "17i-wanted-badman-battle");
		const actorExpBeforeWantedReward = state.actorExp;
		const actorPotBeforeWantedReward = state.pot;
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("wanted battle troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Battle" &&
				next.battlePhase === "reward" &&
				String(next.helpText ?? "").includes("你被奖励了") &&
				next.actorExp > actorExpBeforeWantedReward &&
				next.pot > actorPotBeforeWantedReward
				? next
				: null;
		}, "Wanted badman battle did not show the wanted reward text");
		await screenshot(cdp, "17j-wanted-badman-reward");
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.taskWantedPlace === 0 &&
				next.badmanPlace === 0 &&
				next.badmanName == null &&
				next.actorBadmanKill === wantedBeforeBattle.actorBadmanKill + 1
				? next
				: null;
		}, "Wanted badman battle did not clear the wanted task");
		await screenshot(cdp, "17k-wanted-badman-complete");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.tanId = 1;
				globalThis.__game_party.gainItem(21, 1);
				return true;
			})()`,
		);
		const tanBeforeBattle = await appState(cdp);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 59, npcId: 163 });
		await screenshot(cdp, "17l-tan-leader-scene-event");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (typeof scene?._startBattle !== "function") {
					throw new Error("tan leader Scene_Event battle entry is not initialized");
				}
				scene._startBattle();
				return true;
			})()`,
		);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Tan leader battle did not open",
		);
		assert(
			state.battleEnemyIds.includes(163),
			"Tan leader battle did not include enemy 163",
		);
		await screenshot(cdp, "17m-tan-leader-battle");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("tan battle troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Battle" &&
				next.battlePhase === "reward" &&
				String(next.helpText ?? "").includes("50000经验值") &&
				next.tanId === 2 &&
				next.item21Count === 0 &&
				next.actorExp > tanBeforeBattle.actorExp
				? next
				: null;
		}, "Tan leader battle did not apply the tan reward");
		await screenshot(cdp, "17n-tan-leader-reward");
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		await waitForScene(cdp, "Scene_Map", "Tan leader reward did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor) throw new Error("game actor is not initialized");
				actor.gainExp(150000);
				actor.swordBattle = false;
				actor.unequip?.(0);
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 52, npcId: 148 });
		await screenshot(cdp, "17o-sword-smith-scene-event");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 6 &&
				String(next.helpText ?? "").includes("铸剑师")
				? next
				: null;
		}, "Gan Jiang did not open the sword challenge prompt");
		await screenshot(cdp, "17p-sword-challenge-prompt");
		await press(cdp, "Enter");
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Sword challenge battle did not open",
		);
		assert(state.battlePhase === "sword_message", "Sword challenge did not start with message phase");
		assert(state.battleEnemyIds.includes(149), "Sword challenge did not use enemy 149");
		assert(state.equips[0]?.id === 8, "Sword challenge did not equip the first required weapon");
		assert(String(state.helpText ?? "").includes("大砍刀"), "Sword challenge did not show the first weapon prompt");
		await screenshot(cdp, "17q-sword-challenge-start");
		for (const [index, weaponId] of [8, 15, 25, 21].entries()) {
			state = await appState(cdp);
			assert(
				state.equips[0]?.id === weaponId,
				`Sword challenge stage ${index + 1} did not equip weapon ${weaponId}`,
			);
			await injectKeyWithTicks(cdp, "Enter", 1, 3);
			state = await waitForStateWithTicks(cdp, async () => {
				const next = await appState(cdp);
				return next.sceneName === "Scene_Battle" && next.battlePhase === "input"
					? next
					: null;
			}, `Sword challenge stage ${index + 1} did not enter input phase`);
			await evaluate(
				cdp,
				`(() => {
					const scene = globalThis.__scene_registry?.$scene;
					if (!scene?.troop?.enemies) throw new Error("sword battle troop is not initialized");
					for (const enemy of scene.troop.enemies) enemy.hp = 0;
					return true;
				})()`,
			);
			await injectKeyWithTicks(cdp, "Enter", 1, 5);
			state = await waitForStateWithTicks(cdp, async () => {
				const next = await appState(cdp);
				return next.sceneName === "Scene_Battle" &&
					next.battlePhase === "sword_message" &&
					String(next.helpText ?? "").includes("还考什么") &&
					next.equips[0] == null
					? next
					: null;
			}, `Sword challenge stage ${index + 1} did not show the win message`);
			if (index === 0) {
				await screenshot(cdp, "17r-sword-challenge-win");
			}
			await injectKeyWithTicks(cdp, "Enter", 1, 3);
			if (index < 3) {
				state = await waitForStateWithTicks(cdp, async () => {
					const next = await appState(cdp);
					return next.sceneName === "Scene_Battle" &&
						next.battlePhase === "sword_message" &&
						next.equips[0]?.id === [8, 15, 25, 21][index + 1]
						? next
						: null;
				}, `Sword challenge stage ${index + 2} prompt did not appear`);
			}
		}
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Battle" &&
				next.battlePhase === "sword_message" &&
				next.swordBattle === true &&
				String(next.helpText ?? "").includes("铸剑谷")
				? next
				: null;
		}, "Sword challenge did not show the pass message");
		await screenshot(cdp, "17s-sword-challenge-pass");
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.mapId === 67 &&
				next.player?.x === 9 &&
				next.player?.y === 11 &&
				next.weapon8Count === 0 &&
				next.weapon15Count === 0 &&
				next.weapon21Count === 0 &&
				next.weapon25Count === 0
				? next
				: null;
		}, "Sword challenge did not transfer to Sword Valley");
		await screenshot(cdp, "17t-sword-valley");

		await evaluate(
			cdp,
			`(() => {
				const actors = [...new Set([
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter(Boolean))];
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor.morals = 0;
					actor.gainExp(10);
				}
				globalThis.__game_task.killId = 0;
				globalThis.__game_task.finishFlag = false;
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 18, npcId: 26 });
		await screenshot(cdp, "18-scene-event-ping-yizhi");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 3 &&
				next.taskKillId > 0 &&
				next.taskKillName
				? next
				: null;
		}, "Scene_Event Ping Yizhi kill task was not assigned");
		const pingTargetId = state.taskKillId;
		await screenshot(cdp, "18b-scene-event-ping-yizhi-task");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event Ping Yizhi task did not return to the map");

		await openAnyRealMapScriptedNpcEvent(cdp, pingTargetId);
		await screenshot(cdp, "18c-scene-event-ping-yizhi-target");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (typeof scene?._startBattle !== "function") {
					throw new Error("target Scene_Event battle entry is not initialized");
				}
				scene._startBattle();
				return true;
			})()`,
		);
		await delay(500);
		state = await waitForSceneWithTicks(
			cdp,
			"Scene_Battle",
			"Ping Yizhi target battle did not open",
		);
		assert(
			state.battleEnemyIds.includes(state.taskKillId),
			"Ping Yizhi target battle did not contain the target enemy",
		);
		await screenshot(cdp, "18d-scene-event-ping-yizhi-battle");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (!scene?.troop?.enemies) throw new Error("battle troop is not initialized");
				for (const enemy of scene.troop.enemies) enemy.hp = 0;
				return true;
			})()`,
		);
		await injectKeyWithTicks(cdp, "Enter", 1, 5);
		state = await waitForStateWithTicks(cdp, async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Map" &&
				next.taskKillId === -1 &&
				next.taskFinishFlag === true &&
				next.actorTaskKill === 1
				? next
				: null;
		}, "Ping Yizhi target battle did not mark task as complete");
		await screenshot(cdp, "18e-scene-event-ping-yizhi-complete");

		await openRealMapScriptedNpcEvent(cdp, { mapId: 34, npcId: 39 });
		await screenshot(cdp, "18-real-map-teacher");
		await confirmMenuIndex(cdp, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.teacherId === 39 &&
				next.classId === 1 &&
				next.talkStep === 8 &&
				String(next.helpText ?? "").includes("我爹的功夫") &&
				String(next.helpText ?? "").includes("学会三成")
				? next
				: null;
		}, "Scene_Event apprentice command did not update actor teacher/class");
		await screenshot(cdp, "19-real-map-teacher-response");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.talkStep === 8 &&
				String(next.helpText ?? "").includes("磕了四个") &&
				String(next.helpText ?? "").includes("响头")
				? next
				: null;
		}, "Scene_Event apprentice command did not show the success text");
		await screenshot(cdp, "19b-real-map-teacher-success");
		await injectKeyWithTicks(cdp, "Enter", 1, 3);
		await waitForScene(cdp, "Scene_Map", "Scene_Event apprentice did not return to the map");

		await openRealMapScriptedNpcEvent(cdp, { mapId: 58, npcId: 100000 });
		await screenshot(cdp, "20-scene-event-couple");
		await confirmMenuIndex(cdp, 1);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.marryStep === 2
				? next
				: null;
		}, "Scene_Event couple teach command did not enter IP mode");
		await screenshot(cdp, "21-scene-event-couple-teach");
		await press(cdp, "Escape");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.marryStep === 3
				? next
				: null;
		}, "Scene_Event couple cancel did not enter cancel-confirm mode");
		await screenshot(cdp, "22-scene-event-couple-cancel");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event couple flow did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor?.setCoupleKungfuList) throw new Error("game actor cannot accept couple kungfu list");
				actor.setCoupleKungfuList([]);
				return true;
			})()`,
		);
		await openRealMapScriptedNpcEvent(cdp, { mapId: 58, npcId: 100000 });
		await confirmMenuIndex(cdp, 2);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" && next.marryStep === 5
				? next
				: null;
		}, "Scene_Event couple accept command did not enter wait mode");
		await screenshot(cdp, "22a-scene-event-couple-accept-wait");
		await evaluate(
			cdp,
			`(() => {
				const scene = globalThis.__scene_registry?.$scene;
				if (scene?.sceneName !== "Scene_Event" || !scene.receiveCoupleNetworkMessage) {
					throw new Error("couple Scene_Event is not active");
				}
				scene.receiveCoupleNetworkMessage("kf_list|12080|22060");
				return true;
			})()`,
		);
		await tickFrames(cdp, 2);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.marryStep === 3 &&
				next.helpText?.includes("接受成功") &&
				next.coupleSentMessages.includes("success") &&
				next.coupleKungfuList.some((entry) => entry[0] === 12 && entry[1] === 80) &&
				next.coupleKungfuList.some((entry) => entry[0] === 22 && entry[1] === 60)
				? next
				: null;
		}, "Scene_Event couple accept flow did not store remote kungfu list");
		await screenshot(cdp, "22b-scene-event-couple-accept-success");
		await press(cdp, "Enter");
		await waitForScene(cdp, "Scene_Map", "Scene_Event couple accept flow did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.loseItem(2, 99);
				globalThis.__game_party.loseWeapon(2, 99);
				globalThis.__game_party.loseArmor(3, 99);
				globalThis.__game_party.gainWeapon(1, 1);
				globalThis.__game_party.gainArmor(1, 1);
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor?.learnKungfu) throw new Error("game actor cannot learn kungfu");
				actor.gainExp?.(100000);
				actor.gainMaxSp?.(2000);
				actor.hp = actor.maxhp;
				actor.learnKungfu(2, 20);
				actor.learnKungfu(12, 3, 4);
				actor.setKungfuEquipped?.(12, false);
				return true;
			})()`,
		);
		state = await appState(cdp);
		assert(state.weaponCount === 1, "Browser setup failed to add a weapon");
		assert(state.armorCount === 1, "Browser setup failed to add armor");
		assert(state.kungfuList.some((entry) => entry.id === 12), "Browser setup failed to add kungfu 12");

		await press(cdp, "Escape");
		await delay(400);
		await screenshot(cdp, "23-menu");
		await press(cdp, "ArrowDown");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Skill" &&
				next.skillCategoryActive === true &&
				next.skillEntries.some((entry) => entry.id === 12 && entry.name.includes("八卦"))
				? next
				: null;
		}, "Skill scene did not show kungfu category entries");
		await screenshot(cdp, "23a-skill-category");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Skill" &&
				next.skillCategoryActive === false &&
				next.skillWindowActive === true
				? next
				: null;
		}, "Skill scene did not open the kungfu list");
		for (let i = 0; i < 8 && state.skillSelectedId !== 12; i += 1) {
			await press(cdp, "ArrowDown");
			state = await waitFor(async () => {
				const next = await appState(cdp);
				return next.sceneName === "Scene_Skill" &&
					next.skillWindowActive === true
					? next
					: null;
			}, "Skill scene did not stay on kungfu list while selecting kungfu");
		}
		assert(state.skillSelectedId === 12, "Skill scene did not select kungfu 12");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Skill" &&
				next.skillSelectedId === 12 &&
				next.helpText?.includes(`${next.skillSelectedLevel}/${next.skillSelectedPoints}`)
				? next
				: null;
		}, "Skill scene did not show selected kungfu level/progress help");
		await screenshot(cdp, "23b-skill-list");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Skill" &&
				next.skillCategoryActive === true &&
				next.kungfu12Equipped === true
				? next
				: null;
		}, "Skill scene did not equip selected kungfu");
		await screenshot(cdp, "23c-skill-equipped");
		await press(cdp, "Escape");
		await waitForScene(cdp, "Scene_Menu", "Skill scene did not return to the menu");
		for (let i = 0; i < 6; i += 1) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Practice" &&
				next.practiceSelectedKungfuId === 12
				? next
				: null;
		}, "Practice scene did not open for equipped kungfu");
		await screenshot(cdp, "23d-practice-menu");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			const kungfu12 = next.kungfuList.find((entry) => entry.id === 12);
			return next.sceneName === "Scene_Practice" &&
				next.practicePhase === "practice" &&
				next.practiceProgressVisible === true &&
				kungfu12 != null &&
				(kungfu12.level > 3 || kungfu12.points > 4)
				? next
				: null;
		}, "Practice scene did not advance kungfu progress");
		await screenshot(cdp, "23e-practice-progress");
		await press(cdp, "Escape");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Menu" ||
				(next.sceneName === "Scene_Practice" && next.practicePhase === "command")
				? next
				: null;
		}, "Practice scene did not leave active practice");
		if (state.sceneName === "Scene_Practice") {
			await press(cdp, "Escape");
			await waitForScene(cdp, "Scene_Menu", "Practice scene did not return to the menu");
		}
		await press(cdp, "ArrowDown");
		await press(cdp, "ArrowDown");
		await press(cdp, "Enter");
		await delay(800);
		await screenshot(cdp, "24-equip-menu");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.equips[0]?.id === 1 &&
				next.equips[0]?.atk === 17 &&
				next.equips[0]?.type === 1
				? next
				: null;
		}, "Weapon was not equipped with its runtime weapon type from the browser item scene");
		await screenshot(cdp, "25-equipped");
		const weaponKungfuState = await evaluate(
			cdp,
			`(() => {
				const actor = globalThis.__game_party?.actors?.[0] ?? globalThis.__game_actor;
				if (!actor?.learnKungfu) throw new Error("game actor cannot learn weapon kungfu");
				const weapon = actor.equips?.[0];
				if (!weapon || weapon.id !== 1) throw new Error("weapon is not equipped");
				actor.learnKungfu(4, 12);
				actor.learnKungfu(18, 20);
				actor.setKungfuEquipped?.(18, true);
				const basicId = weapon.type + 3;
				const effectiveLevel = Math.floor((actor.getKungfuLevel?.(basicId) ?? 0) / 2) +
					(actor.getKungfuLevel?.(18) ?? 0);
				return {
					weaponType: weapon.type,
					weaponAtk: weapon.atk,
					basicId,
					effectiveLevel,
					actorAtk: actor.atk,
					physicalAttackFloor: actor.atk + Math.floor(effectiveLevel / 2),
				};
			})()`,
		);
		assert(
			weaponKungfuState.weaponType === 1 &&
				weaponKungfuState.weaponAtk === 17 &&
				weaponKungfuState.basicId === 4 &&
				weaponKungfuState.effectiveLevel === 26 &&
				weaponKungfuState.physicalAttackFloor === weaponKungfuState.actorAtk + 13,
			"Browser weapon kungfu setup did not derive the expected knife kungfu attack state",
		);

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_task.freeWork = 2;
				globalThis.__game_task.findId = 6;
				globalThis.__game_task.findName = "糖葫芦";
				globalThis.__game_task.finishFlag = true;
				globalThis.__game_task.guReward = 88;
				const actors = [...new Set([
					globalThis.__game_actor,
					globalThis.__game_party?.actors?.[0],
					globalThis.__game_actors?.get?.(1),
				].filter(Boolean))];
				if (actors.length === 0) throw new Error("game actor is not initialized");
				for (const actor of actors) {
					actor.gainPot(-actor.pot);
					actor.gainPot(12);
					actor.learnKungfu(11, 3, 4);
				}
				return true;
			})()`,
		);

		await press(cdp, "Escape");
		await delay(500);
		for (let i = 0; i < 3; i++) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Status" &&
				String(next.statusText ?? "").includes("任务") &&
				String(next.statusText ?? "").includes("顾炎武领奖 88") &&
				String(next.statusText ?? "").includes("寻找 糖葫芦") &&
				String(next.statusText ?? "").includes("义工 2")
				? next
				: null;
		}, "Status scene did not display task summary lines");
		await screenshot(cdp, "25b-task-status");
		await press(cdp, "Escape");
		await waitForScene(cdp, "Scene_Menu", "Status scene did not return to the menu");
		for (let i = 0; i < 4; i++) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		await delay(500);
		await screenshot(cdp, "26-save");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.hasSave1 ? next : null;
		}, "Save slot 1 was not created");
		await screenshot(cdp, "27-after-save");

		await press(cdp, "Escape");
		await delay(400);
		for (let i = 0; i < 5; i++) {
			await press(cdp, "ArrowDown");
		}
		await press(cdp, "Enter");
		await delay(700);
		await screenshot(cdp, "28-title-with-save");
		await press(cdp, "ArrowDown");
		await press(cdp, "Enter");
		try {
			state = await waitFor(async () => {
				const next = await appState(cdp);
				return next.actorCount === 1 &&
					next.mapId > 0 &&
					next.taskFreeWork === 2 &&
					next.taskFindId === 6 &&
					next.taskFinishFlag === true &&
					next.actorTaskKill === 1 &&
					next.swordBattle === true &&
					next.pot === 12 &&
					next.teacherId === 39 &&
					next.classId === 1 &&
					next.armor2Count === 1 &&
					next.kungfu11Level === 3
					? next
					: null;
			}, "Continue did not load saved game");
		} catch (error) {
			const debugState = await appState(cdp);
			throw new Error(
				`${error.message}\nContinue state: ${JSON.stringify(debugState, null, 2)}`,
			);
		}
		await screenshot(cdp, "29-continue-loaded");

		assert(
			errors.length === 0,
			`Browser console/page errors:\n${errors.join("\n")}`,
		);

		console.log(
			JSON.stringify(
				{
					ok: true,
					url: targetUrl,
					outputDir,
					finalState: state,
					warnings,
				},
				null,
				2,
			),
		);
	} finally {
		cdp.close();
		await chrome.close();
	}
}

run().catch((error) => {
	console.error(error.stack ?? error.message);
	process.exitCode = 1;
});
