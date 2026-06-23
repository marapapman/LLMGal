const WS_CONNECTING = 0;
const WS_OPEN = 1;
const ENVELOPE_TYPE = "llmgal-couple";
const GLOBAL_CONFIG_KEY = "__llmgalCoupleNetwork";
export const COUPLE_WS_STORAGE_KEY = "llmgal.couple.websocketUrl";

interface WebSocketEventLike {
	data?: unknown;
}

interface CoupleWebSocketLike {
	readonly readyState: number;
	addEventListener(type: "open", listener: () => void): void;
	addEventListener(
		type: "message",
		listener: (event: WebSocketEventLike) => void,
	): void;
	send(data: string): void;
	close?(): void;
}

export type CoupleWebSocketConstructor = new (url: string) => CoupleWebSocketLike;

export interface CoupleWebSocketAdapterConfig {
	url: string;
	channel?: string;
	WebSocketCtor?: CoupleWebSocketConstructor;
}

export class CoupleWebSocketAdapter {
	private readonly _socket: CoupleWebSocketLike;
	private readonly _channel?: string;
	private readonly _inbox: string[] = [];
	private readonly _pending: string[] = [];

	constructor(config: CoupleWebSocketAdapterConfig) {
		const ctor =
			config.WebSocketCtor ??
			(globalThis as { WebSocket?: CoupleWebSocketConstructor }).WebSocket;
		if (ctor == null) {
			throw new Error("WebSocket is not available");
		}
		this._channel = config.channel;
		this._socket = new ctor(config.url);
		this._socket.addEventListener("open", () => this._flushPending());
		this._socket.addEventListener("message", (event) => {
			const message = normalizeIncomingMessage(event.data, this._channel);
			if (message != null) {
				this._inbox.push(message);
			}
		});
	}

	receive(): string | null {
		return this._inbox.shift() ?? null;
	}

	send(message: string): void {
		const payload = encodeOutgoingMessage(message, this._channel);
		if (this._socket.readyState === WS_OPEN) {
			this._socket.send(payload);
			return;
		}
		if (this._socket.readyState === WS_CONNECTING) {
			this._pending.push(payload);
		}
	}

	close(): void {
		this._pending.splice(0, this._pending.length);
		this._socket.close?.();
	}

	private _flushPending(): void {
		while (this._pending.length > 0 && this._socket.readyState === WS_OPEN) {
			const payload = this._pending.shift();
			if (payload != null) {
				this._socket.send(payload);
			}
		}
	}
}

function encodeOutgoingMessage(message: string, channel: string | undefined): string {
	if (channel == null || channel.length === 0) {
		return message;
	}
	return JSON.stringify({
		type: ENVELOPE_TYPE,
		channel,
		message,
	});
}

function normalizeIncomingMessage(
	data: unknown,
	channel: string | undefined,
): string | null {
	if (typeof data !== "string") {
		return null;
	}
	const trimmed = data.trim();
	if (trimmed.length === 0) {
		return null;
	}
	if (trimmed.startsWith("{")) {
		const envelope = parseEnvelope(trimmed);
		if (envelope == null) {
			return null;
		}
		if (channel != null && envelope.channel !== channel) {
			return null;
		}
		return envelope.message;
	}
	const envelope = parseEnvelope(trimmed);
	if (envelope == null) {
		return trimmed;
	}
	if (channel != null && envelope.channel !== channel) {
		return null;
	}
	return envelope.message;
}

function parseEnvelope(data: string): { channel?: string; message: string } | null {
	let parsed: unknown;
	try {
		parsed = JSON.parse(data) as unknown;
	} catch {
		return null;
	}
	if (typeof parsed !== "object" || parsed == null) {
		return null;
	}
	const record = parsed as Record<string, unknown>;
	if (record.type != null && record.type !== ENVELOPE_TYPE) {
		return null;
	}
	if (typeof record.message !== "string" || record.message.trim().length === 0) {
		return null;
	}
	return {
		channel: typeof record.channel === "string" ? record.channel : undefined,
		message: record.message.trim(),
	};
}

export function createConfiguredCoupleNetwork(
	scope: Record<string, unknown> = globalThis as Record<string, unknown>,
): CoupleWebSocketAdapter | null {
	const config =
		normalizeRuntimeConfig(scope[GLOBAL_CONFIG_KEY]) ??
		normalizeStorageConfig(scope);
	if (config == null) {
		return null;
	}
	const WebSocketCtor = config.WebSocketCtor ?? readWebSocketCtor(scope);
	if (WebSocketCtor == null) {
		return null;
	}
	return new CoupleWebSocketAdapter({ ...config, WebSocketCtor });
}

function normalizeRuntimeConfig(
	value: unknown,
): CoupleWebSocketAdapterConfig | null {
	if (typeof value === "string") {
		return normalizeConfigRecord({ url: value });
	}
	if (typeof value !== "object" || value == null) {
		return null;
	}
	return normalizeConfigRecord(value as Record<string, unknown>);
}

function normalizeConfigRecord(
	record: Record<string, unknown>,
): CoupleWebSocketAdapterConfig | null {
	const url = record.url ?? record.wsUrl;
	if (typeof url !== "string" || url.trim().length === 0) {
		return null;
	}
	const channel = record.channel ?? record.roomId;
	const WebSocketCtor =
		typeof record.WebSocketCtor === "function"
			? (record.WebSocketCtor as CoupleWebSocketConstructor)
			: undefined;
	return {
		url: url.trim(),
		channel:
			typeof channel === "string" && channel.trim().length > 0
				? channel.trim()
				: undefined,
		WebSocketCtor,
	};
}

function normalizeStorageConfig(
	scope: Record<string, unknown>,
): CoupleWebSocketAdapterConfig | null {
	const storage = scope.localStorage;
	if (typeof storage !== "object" || storage == null) {
		return null;
	}
	const getItem = (storage as Record<string, unknown>).getItem;
	if (typeof getItem !== "function") {
		return null;
	}
	const url = getItem.call(storage, COUPLE_WS_STORAGE_KEY) as unknown;
	return typeof url === "string" ? normalizeRuntimeConfig(url) : null;
}

function readWebSocketCtor(
	scope: Record<string, unknown>,
): CoupleWebSocketConstructor | undefined {
	return typeof scope.WebSocket === "function"
		? (scope.WebSocket as CoupleWebSocketConstructor)
		: undefined;
}
