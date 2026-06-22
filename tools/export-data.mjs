import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loadMarshalFile } from './lib/marshal-loader.mjs';
import { exportMap } from './lib/map-exporter.mjs';
import { exportGmud, exportGmudCoreSections } from './lib/gmud-exporter.mjs';
import { copyGraphics } from './lib/graphics-copier.mjs';
import { copyAudio } from './lib/audio-copier.mjs';
import { generateManifest } from './lib/manifest.mjs';

const root = process.cwd();
const srcData = join(root, 'RMXP-Hero', 'Data');
const srcGraphics = join(root, 'RMXP-Hero', 'Graphics');
const srcAudio = join(root, 'RMXP-Hero', 'Audio');
const outData = join(root, 'public', 'data');
const outAssets = join(root, 'public', 'assets');
const outMaps = join(outData, 'maps');
const outAudio = join(outAssets, 'audio');
const manifestPath = join(outData, 'manifest.json');

mkdirSync(outMaps, { recursive: true });
mkdirSync(outAudio, { recursive: true });

const tilesets = loadMarshalFile(join(srcData, 'Tilesets.rxdata'));

function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
}

const rxdataFiles = readdirSync(srcData).filter((name) => name.endsWith('.rxdata'));
let mapCount = 0;

for (const file of rxdataFiles) {
  const base = file.replace(/\.rxdata$/, '');
  const input = join(srcData, file);
  const raw = loadMarshalFile(input);
  writeJson(join(outData, `${base}.json`), raw);

  const mapMatch = base.match(/^Map(\d+)$/);
  if (mapMatch) {
    const num = Number.parseInt(mapMatch[1], 10);
    exportMap(input, join(outMaps, `Map${String(num).padStart(3, '0')}.json`), tilesets);
    mapCount++;
  }
}

const gmudFiles = readdirSync(srcData).filter((name) => name.startsWith('Gmud') && name.endsWith('.dat'));
for (const file of gmudFiles) {
  const base = file.replace(/\.dat$/, '');
  const input = join(srcData, file);
  exportGmud(input, join(outData, `${base}.json`));
  if (base === 'GmudCore') {
    exportGmudCoreSections(
      input,
      join(outData, 'GmudSystem.json'),
      join(outData, 'GmudText.json'),
    );
  }
}

copyGraphics(srcGraphics, outAssets);
copyAudio(srcAudio, outAudio);

const manifest = generateManifest(outData, outAssets, manifestPath, root);

console.log(
  `Exported ${rxdataFiles.length} .rxdata files (${mapCount} maps), ${gmudFiles.length} Gmud*.dat files.`,
);
console.log(
  `Manifest: ${manifest.data.length} data, ${manifest.maps.length} maps, ${manifest.graphics.length} graphics, ${manifest.audio.length} audio entries.`,
);
