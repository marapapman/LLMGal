import { loadMarshalFile, normalize } from './marshal-loader.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, basename } from 'node:path';

function eventsToArray(eventsObj) {
  if (Array.isArray(eventsObj)) {
    return eventsObj.map((event, index) => ({
      ...normalize(event),
      id: event?.id ?? index,
    }));
  }
  if (!eventsObj || typeof eventsObj !== 'object') {
    return [];
  }
  return Object.entries(eventsObj)
    .map(([key, event]) => {
      const id = Number.parseInt(key, 10);
      return {
        ...event,
        id: Number.isNaN(id) ? event?.id : id,
      };
    })
    .sort((a, b) => a.id - b.id);
}

export function loadMap(mapPath, tilesets) {
  const raw = loadMarshalFile(mapPath);
  const map = { ...raw };
  if (map.events) {
    map.events = eventsToArray(map.events);
  }
  if (tilesets) {
    const tileset = tilesets[map.tileset_id];
    map.tileset_name = tileset?.tileset_name || tileset?.name || '';
  }
  return map;
}

export function exportMap(mapPath, outputPath, tilesets) {
  const map = loadMap(mapPath, tilesets);
  const payload = {
    width: map.width,
    height: map.height,
    tileset_id: map.tileset_id,
    tileset_name: map.tileset_name || '',
    data: map.data,
    events: map.events,
  };
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

export function extractMapId(fileName) {
  const match = basename(fileName).match(/Map(\d+)\.rxdata$/);
  return match ? Number.parseInt(match[1], 10) : 0;
}
