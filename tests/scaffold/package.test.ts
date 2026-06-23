import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();
const packagePath = path.join(root, 'package.json');

describe('package.json', () => {
  it('contains the required runtime and dev dependencies', () => {
    const raw = fs.readFileSync(packagePath, 'utf8');
    const pkg = JSON.parse(raw);
    const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };

    expect(deps.phaser).toMatch(/^\^?3\.80/);
    expect(deps.typescript).toMatch(/^\^?5/);
    expect(deps.vite).toMatch(/^\^?5/);
    expect(deps.vitest).toBeDefined();
    expect(deps['@savannstm/marshal']).toBeDefined();
  });

  it('contains the required npm scripts', () => {
    const raw = fs.readFileSync(packagePath, 'utf8');
    const pkg = JSON.parse(raw);

    expect(pkg.scripts.dev).toBeDefined();
    expect(pkg.scripts.build).toBeDefined();
    expect(pkg.scripts.preview).toBeDefined();
    expect(pkg.scripts.test).toBeDefined();
    expect(pkg.scripts.export).toBeDefined();
    expect(pkg.scripts.export).toBe('node tools/export-data.mjs');
    expect(pkg.scripts['verify:title-cursor']).toBe('node tools/verify-title-cursor.mjs');
    expect(fs.existsSync(path.join(root, 'tools/verify-title-cursor.mjs'))).toBe(true);
  });
});
