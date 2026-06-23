// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import { loadGmud, loadGmudCoreSections, exportGmud } from '../../tools/lib/gmud-exporter.mjs';
import * as path from 'node:path';
import * as fs from 'node:fs';

const root = process.cwd();
const kungfuPath = path.join(root, 'RMXP-Hero', 'Data', 'GmudKungfu.dat');
const corePath = path.join(root, 'RMXP-Hero', 'Data', 'GmudCore.dat');
const outDir = path.join(root, 'tests', '.tmp', 'data');
const outPath = path.join(outDir, 'GmudKungfu.json');

describe('gmud-exporter', () => {
  beforeAll(() => {
    fs.mkdirSync(outDir, { recursive: true });
  });

  it('loads GmudKungfu.dat with entries that have a name field', () => {
    const data = loadGmud(kungfuPath);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    const named = data.find((item) => item && typeof item === 'object' && 'name' in item);
    expect(named).toBeDefined();
    expect(named.name).toBeTruthy();
  });

  it('writes a JSON file containing kungfu name fields', () => {
    exportGmud(kungfuPath, outPath);
    const json = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    expect(Array.isArray(json)).toBe(true);
    const named = json.find((item) => item && typeof item === 'object' && 'name' in item);
    expect(named).toBeDefined();
    expect(named.name).toBeTruthy();
  });

  it('decodes GmudCore.dat into system and text tables', () => {
    const data = loadGmudCoreSections(corePath);

    expect(data.system.couple_menu).toContain('传授');
    expect(data.text.normal_talk.length).toBeGreaterThan(0);
    expect(data.text.sp_talk_text['1'][0]).toContain('吃豆腐');
    expect(data.text.quest_talk['2'][0]).toContain('换了吧');
    expect(data.text.baishi_text['44'].at(-1)).toContain('你和宝震就是师兄弟');
  });
});
