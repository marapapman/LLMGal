// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import { loadMap, exportMap } from '../../tools/lib/map-exporter.mjs';
import { loadMarshalFile } from '../../tools/lib/marshal-loader.mjs';
import * as path from 'node:path';
import * as fs from 'node:fs';

const root = process.cwd();
const mapPath = path.join(root, 'RMXP-Hero', 'Data', 'Map001.rxdata');
const tilesetsPath = path.join(root, 'RMXP-Hero', 'Data', 'Tilesets.rxdata');
const outDir = path.join(root, 'tests', '.tmp', 'maps');
const outPath = path.join(outDir, 'Map001.json');

describe('map-exporter', () => {
  beforeAll(() => {
    fs.mkdirSync(outDir, { recursive: true });
  });

  it('loads Map001 with multi-layer data, events, and a tileset name', () => {
    const tilesets = loadMarshalFile(tilesetsPath);
    const map = loadMap(mapPath, tilesets);
    expect(map.width).toBeGreaterThan(0);
    expect(map.height).toBeGreaterThan(0);
    expect(Array.isArray(map.data)).toBe(true);
    expect(map.data.length).toBeGreaterThan(0);
    expect(Array.isArray(map.events)).toBe(true);
    expect(map.events.length).toBeGreaterThan(0);
    expect(map.tileset_name).toBeTruthy();
  });

  it('writes a map JSON file with the required fields', () => {
    const tilesets = loadMarshalFile(tilesetsPath);
    exportMap(mapPath, outPath, tilesets);
    const json = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    expect(json.width).toBeGreaterThan(0);
    expect(json.height).toBeGreaterThan(0);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    expect(Array.isArray(json.events)).toBe(true);
    expect(json.tileset_name).toBeTruthy();
  });
});
