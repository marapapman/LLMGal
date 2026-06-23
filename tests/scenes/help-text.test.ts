import { describe, expect, it } from "vitest";
import { splitHelpText } from "../../src/scenes/help-text";

describe("splitHelpText", () => {
	it("splits long help text at punctuation near the line limit", () => {
		expect(splitHelpText("干匠递给你一把大砍刀，说道：先让我夫人试试。")).toEqual([
			"干匠递给你一把大砍刀，说道：",
			"先让我夫人试试。",
		]);
	});

	it("keeps short help text on one line", () => {
		expect(splitHelpText("你看了看干匠，还考什么？")).toEqual([
			"你看了看干匠，还考什么？",
		]);
	});

	it("keeps explicit line breaks within the two-line help window", () => {
		expect(splitHelpText("欢迎来到铸剑谷！你的『青锋』\n铸造需要经验：200000\n铸造需要金钱：150000")).toEqual([
			"欢迎来到铸剑谷！你的『青锋』",
			"铸造需要经验：200000 铸造需要金钱：150000",
		]);
	});
});
