import type { MarryCrc } from "@data/Game_Actor";

const UINT32_MAX = 0xffffffff;

function buildCrc32Table(): Uint32Array {
	const table = new Uint32Array(256);
	for (let index = 0; index < table.length; index += 1) {
		let value = index;
		for (let bit = 0; bit < 8; bit += 1) {
			value = (value & 1) !== 0 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
		}
		table[index] = value >>> 0;
	}
	return table;
}

const CRC32_TABLE = buildCrc32Table();
const TEXT_ENCODER = new TextEncoder();

function parseUint32Text(value: string): number | null {
	const trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) {
		return null;
	}
	const numeric = Number(trimmed);
	if (!Number.isSafeInteger(numeric) || numeric < 0 || numeric > UINT32_MAX) {
		return null;
	}
	return numeric >>> 0;
}

export function crc32Text(text: string, seed = 0): number {
	const bytes = TEXT_ENCODER.encode(text);
	let crc = (seed >>> 0) ^ UINT32_MAX;
	for (const byte of bytes) {
		crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
	}
	return (crc ^ UINT32_MAX) >>> 0;
}

export function encodePlayerCrcMessage(
	marryCrc: MarryCrc | null | undefined,
): string | null {
	if (marryCrc == null) {
		return null;
	}
	return `player_crc|${marryCrc[2]}|${marryCrc[3]}`;
}

export type PlayerCrcVerificationResult = "match" | "mismatch" | "invalid";

export function verifyPlayerCrcMessage(
	message: string,
	marryCrc: MarryCrc | null | undefined,
): PlayerCrcVerificationResult {
	if (marryCrc == null) {
		return "invalid";
	}
	const [command, nameCrcText, keyText] = message.split("|");
	if (command !== "player_crc" || nameCrcText == null || keyText == null) {
		return "invalid";
	}
	const nameCrc = parseUint32Text(nameCrcText);
	const key = parseUint32Text(keyText);
	if (nameCrc == null || key == null) {
		return "invalid";
	}
	const expected = crc32Text(String(nameCrc), key);
	return expected === (marryCrc[1] >>> 0) ? "match" : "mismatch";
}
