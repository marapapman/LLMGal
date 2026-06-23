/**
 * 存档系统 - 持久化 + 内存 fallback
 * 不直接 import 全局变量，通过 getGlobals 延迟引用避免循环依赖。
 */

const SAVE_PREFIX = 'rmxp_save_';
const SAVE_VERSION = 1;

export function clearAllSaves(): void {
  memStore.clear();
  try {
    const ls = (globalThis as { localStorage?: { clear?: () => void } }).localStorage;
    if (ls && typeof ls.clear === 'function') ls.clear();
  } catch { /* ignore */ }
}

// 内存Storage (测试环境/无localStorage时使用)
const memStore = new Map<string, string>();

function storageGet(key: string): string | null {
  try {
    const ls = (globalThis as { localStorage?: { getItem?: (k: string) => string | null } }).localStorage;
    if (ls && typeof ls.getItem === 'function') return ls.getItem(key);
  } catch { /* ignore */ }
  return memStore.get(key) ?? null;
}

function storageSet(key: string, value: string): void {
  try {
    const ls = (globalThis as { localStorage?: { setItem?: (k: string, v: string) => void } }).localStorage;
    if (ls && typeof ls.setItem === 'function') { ls.setItem(key, value); return; }
  } catch { /* ignore */ }
  memStore.set(key, value);
}

function storageRemove(key: string): void {
  try {
    const ls = (globalThis as { localStorage?: { removeItem?: (k: string) => void } }).localStorage;
    if (ls && typeof ls.removeItem === 'function') { ls.removeItem(key); return; }
  } catch { /* ignore */ }
  memStore.delete(key);
}

export interface SaveData {
  version: number;
  system: unknown;
  switches: unknown;
  variables: unknown;
  selfSwitches: unknown;
  party: unknown;
  actors: unknown;
  task: unknown;
  mapId: number;
  playerX: number;
  playerY: number;
  playerDirection: number;
}

export function hasSave(slot: number): boolean {
  return storageGet(`${SAVE_PREFIX}${slot}`) !== null;
}

export function saveGame(slot: number): boolean {
  try {
    const g = getGlobals();
    const data: SaveData = {
      version: SAVE_VERSION,
      system: g.system.toJSON(),
      switches: g.switches.toJSON(),
      variables: g.variables.toJSON(),
      selfSwitches: g.selfSwitches.toJSON(),
      party: g.party.toJSON(),
      actors: g.actors.toJSON(),
      task: g.task?.toJSON() ?? null,
      mapId: g.map?.mapId ?? 0,
      playerX: g.player?.x ?? 0,
      playerY: g.player?.y ?? 0,
      playerDirection: g.player?.direction ?? 2,
    };
    storageSet(`${SAVE_PREFIX}${slot}`, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(slot: number): boolean {
  try {
    const raw = storageGet(`${SAVE_PREFIX}${slot}`);
    if (!raw) return false;
    const data = JSON.parse(raw) as SaveData;
    const g = getGlobals();
    g.system.restore(data.system);
    g.switches.restore(data.switches);
    g.variables.restore(data.variables);
    g.selfSwitches.restore(data.selfSwitches);
    g.actors.restore(data.actors);
    g.party.restore(data.party);
    g.task?.restore(data.task);
    g.task?.syncBadmanRuntime?.(g.temp);
    const leadActor = g.party.actors[0] ?? g.actors.get(1);
    if (leadActor) {
      (globalThis as Record<string, unknown>).__game_actor = leadActor;
    }
    if (g.map) g.map.setup(data.mapId);
    if (g.player) {
      g.player.moveto(data.playerX, data.playerY);
      if (data.playerDirection > 0) {
        g.player.direction = data.playerDirection;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function deleteSave(slot: number): void {
  storageRemove(`${SAVE_PREFIX}${slot}`);
}

function getGlobals() {
  const ns = globalThis as Record<string, unknown>;
  return {
    system: ns.__game_system,
    switches: ns.__game_switches,
    variables: ns.__game_variables,
    selfSwitches: ns.__game_self_switches,
    party: ns.__game_party,
    actors: ns.__game_actors,
    temp: ns.__game_temp,
    task: ns.__game_task,
    map: ns.__game_map,
    player: ns.__game_player,
  } as {
    system: { toJSON(): unknown; restore(d: unknown): void };
    switches: { toJSON(): unknown; restore(d: unknown): void };
    variables: { toJSON(): unknown; restore(d: unknown): void };
    selfSwitches: { toJSON(): unknown; restore(d: unknown): void };
    party: { actors: readonly unknown[]; toJSON(): unknown; restore(d: unknown): void };
    actors: { get(id: number): unknown; toJSON(): unknown; restore(d: unknown): void };
    temp: { badmanPlace?: number; badMan?: unknown } | undefined;
    task: {
      toJSON(): unknown;
      restore(d: unknown): void;
      syncBadmanRuntime?(runtime?: { badmanPlace?: number; badMan?: unknown }): void;
    } | undefined;
    map: { mapId: number; setup(id: number): void } | undefined;
    player: { x: number; y: number; direction: number; moveto(x: number, y: number): void } | undefined;
  };
}
