import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();
const mainPath = path.join(root, 'src', 'shell', 'main.ts');
const indexPath = path.join(root, 'index.html');

describe('shell entry point', () => {
  it('creates a Phaser.Game with the required configuration', () => {
    const main = fs.readFileSync(mainPath, 'utf8');

    expect(main).toMatch(/new\s+Phaser\.Game\s*\(/);
    expect(main).toMatch(/type\s*:\s*Phaser\.AUTO/);
    expect(main).toMatch(/width\s*:\s*640/);
    expect(main).toMatch(/height\s*:\s*480/);
    expect(main).toMatch(/parent\s*:\s*['"]game['"]/);
    expect(main).toMatch(/mode\s*:\s*Phaser\.Scale\.FIT/);
  });

  it('mounts the game into a div with id "game"', () => {
    const html = fs.readFileSync(indexPath, 'utf8');
    expect(html).toMatch(/<div\s+id\s*=\s*['"]game['"]\s*>/);
  });
});
