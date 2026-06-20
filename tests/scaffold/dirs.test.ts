import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();

describe('directory structure', () => {
  it('creates the required source and public directories', () => {
    const dirs = [
      'src/rgss',
      'src/data',
      'src/systems',
      'src/scenes',
      'src/shell',
      'public/data',
      'public/assets',
    ];

    for (const dir of dirs) {
      const stat = fs.statSync(path.join(root, dir));
      expect(stat.isDirectory()).toBe(true);
    }
  });
});
