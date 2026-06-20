import { load } from '@savannstm/marshal';
import { inflateSync } from 'node:zlib';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { normalize } from './marshal-loader.mjs';

/**
 * Gmud*.dat 文件有两种结构：
 *  1. 直接是一段 Ruby Marshal（如 GmudConfig.dat 是数组、GmudCore.dat 是数组）。
 *  2. 外层是 Marshal 的字符串对象，其字节内容是一段 zlib 流，解压后才是真正的 Ruby Marshal
 *     （如 GmudKungfu/Enemy/Item/Skill/Task/Weapon/Armor/EnemyPlus）。
 *
 * 由于 @savannstm/marshal 的 load() 在截断 buffer 上也能成功返回（不校验是否消费完整流），
 * 不能用基于二分搜索的 loadAllMarshalObjects 切分；这里直接对整个文件 load 一次，
 * 再按需解一层 zlib。
 */
function unwrap(value) {
  if (
    value &&
    typeof value === 'object' &&
    value.__type === 'bytes' &&
    Array.isArray(value.data)
  ) {
    const inflated = inflateSync(Buffer.from(value.data));
    return normalize(load(inflated));
  }
  return value;
}

export function loadGmud(filePath) {
  const buffer = readFileSync(filePath);
  const top = load(buffer);
  const data = unwrap(top);
  return data === undefined ? null : data;
}

export function exportGmud(filePath, outputPath) {
  const data = loadGmud(filePath);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');
  return data;
}
