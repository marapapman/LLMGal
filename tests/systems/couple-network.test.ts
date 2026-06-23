import { describe, expect, it } from "vitest";
import {
	crc32Text,
	encodePlayerCrcMessage,
	verifyPlayerCrcMessage,
} from "../../src/systems/couple-network";
import type { MarryCrc } from "../../src/data/Game_Actor";

describe("couple-network protocol helpers", () => {
	it("matches zlib crc32 fixtures, including seeded updates", () => {
		expect(crc32Text("abc")).toBe(891568578);
		expect(crc32Text("12345", 1277298667)).toBe(1847813868);
	});

	it("encodes and verifies player crc messages", () => {
		const marryCrc: MarryCrc = ["测试对象", 2719688072, 9001, 634488500];

		expect(encodePlayerCrcMessage(marryCrc)).toBe("player_crc|9001|634488500");
		expect(verifyPlayerCrcMessage("player_crc|9001|634488500", marryCrc)).toBe("match");
		expect(verifyPlayerCrcMessage("player_crc|9002|634488500", marryCrc)).toBe("mismatch");
		expect(verifyPlayerCrcMessage("kf_list", marryCrc)).toBe("invalid");
	});
});
