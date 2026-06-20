// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { loadMarshalFile } from '../../tools/lib/marshal-loader.mjs';
import * as path from 'node:path';

const root = process.cwd();
const mapPath = path.join(root, 'RMXP-Hero', 'Data', 'Map001.rxdata');

describe('marshal-loader', () => {
  it('parses Map001.rxdata into a clean object with width and height', () => {
    const map = loadMarshalFile(mapPath);
    expect(map.width).toBeGreaterThan(0);
    expect(map.height).toBeGreaterThan(0);
  });

  it('decodes the map Table into a multi-layer tile ID array', () => {
    const map = loadMarshalFile(mapPath);
    expect(Array.isArray(map.data)).toBe(true);
    expect(map.data.length).toBeGreaterThan(0);
    expect(Array.isArray(map.data[0])).toBe(true);
    expect(map.data[0].length).toBe(map.height);
    expect(map.data[0][0].length).toBe(map.width);
  });

  it('exposes events and converts symbol instance-variable keys to strings', () => {
    const map = loadMarshalFile(mapPath);
    expect(map.events).toBeDefined();
    expect(Object.keys(map.events).length).toBeGreaterThan(0);
    const keys = Object.keys(map);
    expect(keys.some((k) => k.startsWith('__symbol__'))).toBe(false);
    expect(keys).toContain('width');
    expect(keys).toContain('height');
    expect(keys).toContain('tileset_id');
    expect(keys).toContain('events');
  });
});
