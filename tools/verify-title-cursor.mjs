import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vitestBin = path.join(
	root,
	"node_modules",
	".bin",
	process.platform === "win32" ? "vitest.cmd" : "vitest",
);

const args = [
	"run",
	"tests/scenes/Scene_Title.test.ts",
	"tests/rgss/window/golden.test.ts",
];

const child = spawn(vitestBin, args, {
	cwd: root,
	stdio: "inherit",
});

child.on("exit", (code, signal) => {
	if (signal != null) {
		process.kill(process.pid, signal);
		return;
	}
	process.exit(code ?? 1);
});

child.on("error", (error) => {
	console.error(error);
	process.exit(1);
});
