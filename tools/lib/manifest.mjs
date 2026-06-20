import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

function toUrlPath(filePath) {
  return filePath.split(sep).join('/');
}

function fileType(fileName) {
  const ext = extname(fileName).toLowerCase();
  if (ext === '.png') return 'image';
  if (ext === '.ogg' || ext === '.mp3' || ext === '.wav') return 'audio';
  if (ext === '.json') return 'json';
  return 'binary';
}

function walkAssets(dir, rootDir, list, excludeDir = null) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (excludeDir && full === excludeDir) continue;
      walkAssets(full, rootDir, list, excludeDir);
    } else {
      list.push({
        path: toUrlPath(relative(rootDir, full)),
        type: fileType(entry.name),
      });
    }
  }
}

export function generateManifest(dataDir, assetsDir, outputPath, rootDir = process.cwd()) {
  const manifest = {
    data: [],
    maps: [],
    graphics: [],
    audio: [],
  };

  for (const entry of readdirSync(dataDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    if (entry.name === 'manifest.json') continue;
    const full = join(dataDir, entry.name);
    manifest.data.push({
      path: toUrlPath(relative(rootDir, full)),
      type: 'json',
    });
  }

  const mapsDir = join(dataDir, 'maps');
  try {
    for (const entry of readdirSync(mapsDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const full = join(mapsDir, entry.name);
      manifest.maps.push({
        path: toUrlPath(relative(rootDir, full)),
        type: 'json',
      });
    }
  } catch {
    // maps directory may be missing
  }

  const audioDir = join(assetsDir, 'audio');
  walkAssets(assetsDir, rootDir, manifest.graphics, audioDir);

  try {
    walkAssets(audioDir, rootDir, manifest.audio);
  } catch {
    // audio directory may be missing
  }

  writeFileSync(outputPath, JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}
