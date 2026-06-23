import { beforeEach, describe, expect, it } from "vitest";
import {
	COUPLE_WS_STORAGE_KEY,
	CoupleWebSocketAdapter,
	createConfiguredCoupleNetwork,
} from "../../src/systems/couple-websocket";

interface FakeMessageEvent {
	data?: unknown;
}

class FakeWebSocket {
	static instances: FakeWebSocket[] = [];

	readonly url: string;
	readyState = 0;
	readonly sent: string[] = [];
	private readonly _listeners: Record<string, ((event: FakeMessageEvent) => void)[]> = {};

	constructor(url: string) {
		this.url = url;
		FakeWebSocket.instances.push(this);
	}

	addEventListener(type: "open", listener: () => void): void;
	addEventListener(
		type: "message",
		listener: (event: FakeMessageEvent) => void,
	): void;
	addEventListener(
		type: "open" | "message",
		listener: (() => void) | ((event: FakeMessageEvent) => void),
	): void {
		const listeners = this._listeners[type] ?? [];
		listeners.push(listener as (event: FakeMessageEvent) => void);
		this._listeners[type] = listeners;
	}

	send(data: string): void {
		this.sent.push(data);
	}

	close(): void {
		this.readyState = 3;
	}

	open(): void {
		this.readyState = 1;
		this._dispatch("open", {});
	}

	emitMessage(data: string): void {
		this._dispatch("message", { data });
	}

	private _dispatch(type: string, event: FakeMessageEvent): void {
		for (const listener of this._listeners[type] ?? []) {
			listener(event);
		}
	}
}

describe("CoupleWebSocketAdapter", () => {
	beforeEach(() => {
		FakeWebSocket.instances = [];
	});

	it("queues outgoing messages until the WebSocket opens", () => {
		const adapter = new CoupleWebSocketAdapter({
			url: "ws://127.0.0.1:8787",
			channel: "room-a",
			WebSocketCtor: FakeWebSocket,
		});
		const socket = FakeWebSocket.instances[0];

		adapter.send("request_player_crc");

		expect(socket.sent).toEqual([]);

		socket.open();

		expect(JSON.parse(socket.sent[0] ?? "{}")).toEqual({
			type: "llmgal-couple",
			channel: "room-a",
			message: "request_player_crc",
		});
	});

	it("receives matching channel envelopes and ignores other messages", () => {
		const adapter = new CoupleWebSocketAdapter({
			url: "ws://127.0.0.1:8787",
			channel: "room-a",
			WebSocketCtor: FakeWebSocket,
		});
		const socket = FakeWebSocket.instances[0];

		socket.emitMessage(JSON.stringify({
			type: "llmgal-couple",
			channel: "room-b",
			message: "kf_list",
		}));
		socket.emitMessage(JSON.stringify({
			type: "other",
			channel: "room-a",
			message: "error_player",
		}));
		socket.emitMessage(JSON.stringify({
			type: "llmgal-couple",
			channel: "room-a",
			message: "success",
		}));

		expect(adapter.receive()).toBe("success");
		expect(adapter.receive()).toBeNull();
	});

	it("creates an adapter from global runtime config", () => {
		const adapter = createConfiguredCoupleNetwork({
			__llmgalCoupleNetwork: {
				url: "ws://127.0.0.1:8787",
				roomId: "room-a",
				WebSocketCtor: FakeWebSocket,
			},
		});

		expect(adapter).toBeInstanceOf(CoupleWebSocketAdapter);
		expect(FakeWebSocket.instances[0].url).toBe("ws://127.0.0.1:8787");
	});

	it("creates an adapter from localStorage when a WebSocket constructor exists", () => {
		const adapter = createConfiguredCoupleNetwork({
			WebSocket: FakeWebSocket,
			localStorage: {
				getItem: (key: string) =>
					key === COUPLE_WS_STORAGE_KEY ? "ws://127.0.0.1:8787" : null,
			},
		});

		expect(adapter).toBeInstanceOf(CoupleWebSocketAdapter);
		expect(FakeWebSocket.instances[0].url).toBe("ws://127.0.0.1:8787");
	});
});
