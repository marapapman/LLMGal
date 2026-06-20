import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function copyGraphics(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const src = join(sourceDir, entry.name);
    const dest = join(targetDir, entry.name);
    cpSync(src, dest, { recursive: true, force: true });
  }
  return targetDir;
}
