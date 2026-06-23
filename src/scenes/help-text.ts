const HELP_TEXT_LINE_LIMIT = 19;
const HELP_TEXT_SPLIT_MARKS = new Set(["，", "。", "：", "！", "？"]);

export function splitHelpText(text: string): readonly [string, string?] {
	if (text.includes("\n")) {
		const lines = text.split(/\n+/).filter((line) => line.length > 0);
		return [
			lines[0] ?? "",
			lines.length > 1 ? lines.slice(1).join(" ") : undefined,
		];
	}
	const chars = [...text];
	if (chars.length <= HELP_TEXT_LINE_LIMIT) {
		return [text];
	}
	const minSplit = Math.floor(HELP_TEXT_LINE_LIMIT * 0.6);
	let splitAt = HELP_TEXT_LINE_LIMIT;
	for (let index = 0; index < HELP_TEXT_LINE_LIMIT; index += 1) {
		if (index + 1 >= minSplit && HELP_TEXT_SPLIT_MARKS.has(chars[index])) {
			splitAt = index + 1;
		}
	}
	return [
		chars.slice(0, splitAt).join(""),
		chars.slice(splitAt).join(""),
	];
}
