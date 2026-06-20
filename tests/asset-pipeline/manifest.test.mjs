// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import { generateManifest } from '../../tools/lib/manifest.mjs';
import * as path from 'node:path';
import * as fs from 'node:fs';

const root = process.cwd();
const tmpDir = path.join(root, 'tests', '.tmp', 'manifest');
const dataDir = path.join(tmpDir, 'data');
const mapsDir = path.join(dataDir, 'maps');
const assetsDir = path.join(tmpDir, 'assets');
const audioDir = path.join(assetsDir, 'audio');
const manifestPath = path.join(dataDir, 'manifest.json');

describe('manifest', () => {
  beforeAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.mkdirSync(mapsDir, { recursive: true });
    fs.mkdirSync(audioDir, { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'Actors.json'), '{}');
    fs.writeFileSync(path.join(mapsDir, 'Map001.json'), '{}');
    fs.mkdirSync(path.join(assetsDir, 'Tilesets'), { recursive: true });
    fs.writeFileSync(path.join(assetsDir, 'Tilesets', '001.png'), 'png');
    fs.mkdirSync(path.join(audioDir, 'se'), { recursive: true });
    fs.writeFileSync(path.join(audioDir, 'se', 'click.ogg'), 'ogg');
  });

  it('counts every exported data, map, graphic and audio file', () => {
    const manifest = generateManifest(dataDir, assetsDir, manifestPath, tmpDir);
    expect(manifest.data).toHaveLength(1);
    expect(manifest.maps).toHaveLength(1);
    expect(manifest.graphics).toHaveLength(1);
    expect(manifest.audio).toHaveLength(1);
    expect(fs.existsSync(manifestPath)).toBe(true);
  });
});
