import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();
const tsconfigPath = path.join(root, 'tsconfig.json');

describe('tsconfig.json', () => {
  it('enables strict mode', () => {
    const raw = fs.readFileSync(tsconfigPath, 'utf8');
    const config = JSON.parse(raw);
    expect(config.compilerOptions.strict).toBe(true);
  });

  it('maps all five path aliases to src layers', () => {
    const raw = fs.readFileSync(tsconfigPath, 'utf8');
    const config = JSON.parse(raw);
    const paths = config.compilerOptions.paths;
    expect(paths).toBeDefined();

    const aliases = [
      { alias: '@rgss', dir: 'rgss' },
      { alias: '@data', dir: 'data' },
      { alias: '@systems', dir: 'systems' },
      { alias: '@scenes', dir: 'scenes' },
      { alias: '@shell', dir: 'shell' },
    ];

    for (const { alias, dir } of aliases) {
      const key = `${alias}/*`;
      expect(paths[key]).toBeDefined();
      expect(paths[key]).toContain(`src/${dir}/*`);
    }
  });
});
