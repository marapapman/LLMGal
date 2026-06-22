import { describe, expect, it } from "vitest";
import { Window_StudyProgress } from "../../../src/rgss/window/Window_StudyProgress";

describe("study windows", () => {
	it("renders and clamps study progress values", () => {
		const progress = new Window_StudyProgress(0, 0, 352, 64);

		progress.setProgress(15, 40, 5);

		expect(progress.points).toBe(15);
		expect(progress.required).toBe(40);
		expect(progress.level).toBe(5);
		expect(progress.ratio).toBe(0.375);
		expect(progress.contents.textOps.map((op) => op.text).join("\n")).toContain(
			"15/40 Lv.5",
		);

		progress.setProgress(50, 40, 6);
		expect(progress.ratio).toBe(1);
	});
});
