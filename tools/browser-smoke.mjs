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
			const actor = globalThis.__game_actor ?? party?.actors?.[0] ?? null;
			return {
				sceneName: scene?.sceneName ?? globalThis.__current_scene_name ?? null,
				canvasCount: document.querySelectorAll("canvas").length,
				actorCount: party?.actors?.length ?? 0,
				actorName: actor?.name ?? null,
				mapId: map?.mapId ?? null,
				player: player
					? { x: player.x, y: player.y }
					: null,
				gold: party?.gold ?? 0,
				taskFreeWork: task?.freeWork ?? null,
				taskFindType: task?.findType ?? null,
				taskFindId: task?.findId ?? null,
				taskGuReward: task?.guReward ?? null,
				taskFinishFlag: task?.finishFlag ?? null,
				actorExp: actor?.exp ?? null,
				pot: actor?.pot ?? null,
				teacherId: actor?.teacherId ?? null,
				classId: actor?.classId ?? null,
				kungfu11Level: actor?.getKungfuLevel?.(11) ?? null,
				sceneNpcId: scene?.npcId ?? null,
				marryStep: scene?.marryStep ?? null,
				talkStep: scene?.talkStep ?? null,
				item1Count: party?.itemNumber?.(1) ?? 0,
				item6Count: party?.itemNumber?.(6) ?? 0,
				weaponCount: party?.weaponNumber?.(1) ?? 0,
				armorCount: party?.armorNumber?.(1) ?? 0,
				armor2Count: party?.armorNumber?.(2) ?? 0,
				equips: actor?.equips?.map((item) =>
					item == null ? null : { id: item.id, name: item.name ?? "" },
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

async function callSceneEvent(cdp, npcId) {
	await evaluate(
		cdp,
		`(() => {
			globalThis.__game_temp.eventCalling = true;
			globalThis.__game_temp.eventType = 0;
			globalThis.__game_temp.eventId = ${JSON.stringify(npcId)};
			globalThis.__game_temp.eventNumber = 1;
			return true;
		})()`,
	);
	return waitFor(async () => {
		const state = await appState(cdp);
		return state.sceneName === "Scene_Event" && state.sceneNpcId === npcId
			? state
			: null;
	}, `Scene_Event did not open for NPC ${npcId}`);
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

		await callSceneEvent(cdp, 1);
		await screenshot(cdp, "07-scene-event-merchant");
		await confirmMenuIndex(cdp, 3);
		await waitForScene(cdp, "Scene_Shop", "Scene_Event trade did not open Scene_Shop");
		await screenshot(cdp, "08-scene-event-trade-shop");
		await press(cdp, "Escape");
		await waitForScene(cdp, "Scene_Map", "Scene_Event trade shop did not return to the map");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_party.gainItem(6, 2);
				return true;
			})()`,
		);
		await callSceneEvent(cdp, 2);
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
		await callSceneEvent(cdp, 10);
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

		await callSceneEvent(cdp, 31);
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

		await callSceneEvent(cdp, 39);
		await screenshot(cdp, "18-scene-event-teacher");
		await confirmMenuIndex(cdp, 3);
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.sceneName === "Scene_Event" &&
				next.teacherId === 39 &&
				next.classId === 1
				? next
				: null;
		}, "Scene_Event apprentice command did not update actor teacher/class");
		await screenshot(cdp, "19-scene-event-teacher-accepted");
		await press(cdp, "Escape");
		await waitForScene(cdp, "Scene_Map", "Scene_Event apprentice did not return to the map");

		await callSceneEvent(cdp, 100000);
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
				globalThis.__game_party.gainWeapon(1, 1);
				globalThis.__game_party.gainArmor(1, 1);
				return true;
			})()`,
		);
		state = await appState(cdp);
		assert(state.weaponCount === 1, "Browser setup failed to add a weapon");
		assert(state.armorCount === 1, "Browser setup failed to add armor");

		await press(cdp, "Escape");
		await delay(400);
		await screenshot(cdp, "23-menu");
		await press(cdp, "ArrowDown");
		await press(cdp, "ArrowDown");
		await press(cdp, "Enter");
		await delay(800);
		await screenshot(cdp, "24-equip-menu");
		await press(cdp, "Enter");
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.equips[0]?.id === 1 ? next : null;
		}, "Weapon was not equipped from the browser item scene");
		await screenshot(cdp, "25-equipped");

		await evaluate(
			cdp,
			`(() => {
				globalThis.__game_task.freeWork = 2;
				globalThis.__game_task.findId = 6;
				globalThis.__game_task.finishFlag = true;
				const actor = globalThis.__game_actor ?? globalThis.__game_party?.actors?.[0];
				if (!actor) throw new Error("game actor is not initialized");
				actor.gainPot(12);
				actor.learnKungfu(11, 3, 4);
				return true;
			})()`,
		);

		await press(cdp, "Escape");
		await delay(500);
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
		state = await waitFor(async () => {
			const next = await appState(cdp);
			return next.actorCount === 1 &&
				next.mapId > 0 &&
				next.taskFreeWork === 2 &&
				next.taskFindId === 6 &&
				next.taskFinishFlag === true &&
				next.pot === 12 &&
				next.teacherId === 39 &&
				next.classId === 1 &&
				next.armor2Count === 1 &&
				next.kungfu11Level === 3
				? next
				: null;
		}, "Continue did not load saved game");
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
