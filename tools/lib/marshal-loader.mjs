import { load } from '@savannstm/marshal';
import { readFileSync } from 'node:fs';

const SYMBOL_PREFIX = '__symbol__';

function decodeKey(key) {
  if (typeof key !== 'string') return key;
  if (key.startsWith(SYMBOL_PREFIX)) {
    let rest = key.slice(SYMBOL_PREFIX.length);
    if (rest.startsWith('@')) {
      rest = rest.slice(1);
    }
    return rest;
  }
  if (key === '__null__') return null;
  if (key.startsWith('__integer__')) {
    return parseInt(key.slice('__integer__'.length), 10);
  }
  if (key.startsWith('__float__')) {
    return parseFloat(key.slice('__float__'.length));
  }
  if (key.startsWith('__array__')) {
    return JSON.parse(key.slice('__array__'.length));
  }
  if (key.startsWith('__object__')) {
    return JSON.parse(key.slice('__object__'.length));
  }
  return key;
}

function decodeTable(obj) {
  const bytesArr = obj?.__userDefined;
  if (!Array.isArray(bytesArr) || bytesArr.length < 20) {
    return obj;
  }
  const buf = Buffer.from(bytesArr);
  const dim = buf.readInt32LE(0);
  const xsize = buf.readInt32LE(4);
  const ysize = buf.readInt32LE(8);
  const zsize = buf.readInt32LE(12);
  const size = buf.readInt32LE(16);
  const expected = 20 + size * 2;
  if (buf.length < expected || size < 0) {
    return obj;
  }

  const data = [];
  let idx = 0;
  for (let z = 0; z < zsize; z++) {
    const layer = [];
    for (let y = 0; y < ysize; y++) {
      const row = [];
      for (let x = 0; x < xsize; x++) {
        const offset = 20 + idx * 2;
        row.push(buf.readUInt16LE(offset));
        idx++;
      }
      layer.push(row);
    }
    data.push(layer);
  }

  if (dim === 1) return data[0]?.[0] ?? data;
  if (dim === 2) return data[0] ?? data;
  return data;
}

export function normalize(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'string' && value.startsWith(SYMBOL_PREFIX)) {
      return value.slice(SYMBOL_PREFIX.length);
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(normalize);
  }

  if (value.__type === 'bigint') {
    return value.value;
  }

  if (value.__type === 'bytes') {
    // Ruby 字符串被 @savannstm/marshal 解码为 bytes 对象；项目内为 UTF-8 文本，转回字符串。
    try {
      return Buffer.from(value.data).toString('utf8');
    } catch {
      return value;
    }
  }

  if (value.__type === 'regexp') {
    return value;
  }

  const className =
    typeof value.__class === 'string' ? value.__class.replace(SYMBOL_PREFIX, '') : '';
  if (className.endsWith('Table')) {
    const decoded = decodeTable(value);
    if (decoded !== value) {
      return decoded;
    }
  }

  const out = {};
  if (value.__class !== undefined) {
    out.__class = normalize(value.__class);
  }
  for (const [key, v] of Object.entries(value)) {
    if (key === '__class' || key === '__type') {
      continue;
    }
    const newKey = decodeKey(key);
    out[newKey] = normalize(v);
  }
  return out;
}

function loadOneSection(buffer) {
  if (buffer.length < 2) {
    throw new TypeError('Marshal data is too short');
  }

  let low = 2;
  let high = Math.min(1024, buffer.length);

  while (true) {
    try {
      load(buffer.slice(0, high));
      break;
    } catch {
      low = high + 1;
      high *= 2;
      if (high > buffer.length) {
        high = buffer.length;
      }
      if (low > buffer.length) {
        throw new TypeError('Could not find a valid Marshal section');
      }
    }
  }

  let best = high;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    try {
      load(buffer.slice(0, mid));
      best = mid;
      high = mid - 1;
    } catch {
      low = mid + 1;
    }
  }

  return { value: load(buffer.slice(0, best)), length: best };
}

export function loadMarshalFile(path) {
  const buffer = readFileSync(path);
  return normalize(load(buffer));
}

export function loadAllMarshalObjects(path) {
  const buffer = readFileSync(path);
  const objects = [];
  let offset = 0;
  while (offset < buffer.length) {
    const { value, length } = loadOneSection(buffer.slice(offset));
    objects.push(normalize(value));
    offset += length;
  }
  return objects;
}
