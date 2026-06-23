import tilesetsJson from '../../../public/data/Tilesets.json';
import { Game_Character } from './Game_Character';
import { Game_Event } from './Game_Event';

export interface MapEventData {
  id: number;
  name: string;
  x: number;
  y: number;
  pages: EventPageData[];
}

export interface EventPageData {
  condition: EventConditionData;
  graphic: EventGraphicData;
  move_type: number;
  move_speed: number;
  move_frequency: number;
  move_route: MoveRouteData;
  walk_anime: boolean;
  step_anime: boolean;
  direction_fix: boolean;
  through: boolean;
  always_on_top: boolean;
  trigger: number;
  list: EventCommandData[];
}

export interface EventConditionData {
  switch1_valid: boolean;
  switch1_id: number;
  switch2_valid: boolean;
  switch2_id: number;
  variable_valid: boolean;
  variable_id: number;
  variable_value: number;
  self_switch_valid: boolean;
  self_switch_ch: string;
}

export interface EventGraphicData {
  tile_id: number;
  character_name: string;
  character_hue: number;
  direction: number;
  pattern: number;
  opacity: number;
  blend_type: number;
}

export interface MoveRouteData {
  list: MoveCommandData[];
  repeat: boolean;
  skippable: boolean;
}

export interface MoveCommandData {
  code: number;
  parameters: unknown[];
}

export interface EventCommandData {
  code: number;
  parameters: unknown[];
  indent?: number;
}

export interface TilesetData {
  id: number;
  tileset_name: string;
  autotile_names: string[];
  panorama_name: string;
  panorama_hue: number;
  fog_name: string;
  fog_hue: number;
  fog_opacity: number;
  fog_blend_type: number;
  fog_zoom: number;
  fog_sx: number;
  fog_sy: number;
  battleback_name: string;
  passages: number[];
  priorities: number[];
  terrain_tags: number[];
}

export interface MapData {
  width: number;
  height: number;
  tileset_id: number;
  tileset_name: string;
  data: number[][][];
  events: MapEventData[] | Record<string, MapEventData>;
  encounter_list?: unknown[];
  encounter_step?: number;
}

const tilesets = (tilesetsJson as (TilesetData | null)[]).slice(1) as TilesetData[];

function cloneEventData(eventData: MapEventData, id: number): MapEventData {
  return {
    ...eventData,
    id,
    pages: eventData.pages.map((page) => ({
      ...page,
      condition: { ...page.condition },
      graphic: { ...page.graphic },
      move_route: {
        ...page.move_route,
        list: page.move_route.list.map((command) => ({
          ...command,
          parameters: [...command.parameters],
        })),
      },
      list: page.list.map((command) => ({
        ...command,
        parameters: [...command.parameters],
      })),
    })),
  };
}

function isBadmanEventData(value: unknown): value is MapEventData {
  return typeof value === 'object' &&
    value != null &&
    Number.isFinite(Number((value as { id?: unknown }).id)) &&
    typeof (value as { name?: unknown }).name === 'string' &&
    Array.isArray((value as { pages?: unknown }).pages);
}

function runtimeBadmanEvent(mapId: number): MapEventData | null {
  const temp = (globalThis as {
    __game_temp?: { badmanPlace?: unknown; badMan?: unknown };
  }).__game_temp;
  if (Number(temp?.badmanPlace) !== mapId || !isBadmanEventData(temp?.badMan)) {
    return null;
  }
  return temp.badMan;
}

// @ts-ignore import.meta.glob is provided by Vite at runtime
const mapModules = import.meta.glob('../../../public/data/maps/Map*.json', {
  eager: true,
}) as Record<string, { default: MapData }>;

export class Game_Map {
  public displayX = 0;
  public displayY = 0;
  public needRefresh = false;

  private _mapId = 0;
  private _mapData: MapData | null = null;
  private _tileset: TilesetData | null = null;
  private _events = new Map<number, Game_Event>();

  setup(map_id: number): void {
    this._mapId = map_id;
    const fileName = `Map${String(map_id).padStart(3, '0')}.json`;
    const entry = Object.entries(mapModules).find(([path]) =>
      path.endsWith(fileName),
    );
    if (!entry) {
      throw new Error(`Map data not found for map ${map_id}`);
    }
    this._mapData = entry[1].default;
    this._tileset = tilesets[this._mapData.tileset_id - 1] ?? null;
    this.displayX = 0;
    this.displayY = 0;
    this.needRefresh = false;
    this._buildEvents();
  }

  get mapId(): number {
    return this._mapId;
  }

  get width(): number {
    return this._mapData?.width ?? 0;
  }

  get height(): number {
    return this._mapData?.height ?? 0;
  }

  get data(): number[][][] {
    return this._mapData?.data ?? [];
  }

  get events(): Map<number, Game_Event> {
    return this._events;
  }

  get passages(): number[] {
    return this._tileset?.passages ?? [];
  }

  get priorities(): number[] {
    return this._tileset?.priorities ?? [];
  }

  get terrainTags(): number[] {
    return this._tileset?.terrain_tags ?? [];
  }

  get autotileNames(): string[] {
    return this._tileset?.autotile_names ?? [];
  }

  get tilesetName(): string {
    return this._mapData?.tileset_name ?? '';
  }

  get panoramaName(): string {
    return this._tileset?.panorama_name ?? '';
  }

  get panoramaHue(): number {
    return this._tileset?.panorama_hue ?? 0;
  }

  get encounterStep(): number {
    return this._mapData?.encounter_step ?? 30;
  }

  get encounterList(): unknown[] {
    return this._mapData?.encounter_list ?? [];
  }

  toJSON(): unknown {
    return { mapId: this._mapId };
  }

  update(): void {
    if (this.needRefresh) {
      this._buildEvents();
      this.needRefresh = false;
    }
    for (const event of this._events.values()) {
      event.update();
    }
  }

  refresh(): void {
    this._buildEvents();
    this.needRefresh = false;
  }

  valid(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  passable(x: number, y: number, d: number, selfEvent?: Game_Character): boolean {
    if (!this.valid(x, y)) {
      return false;
    }
    const bit = d === 0 || d === 10 ? 0 : (1 << (d / 2 - 1)) & 0x0f;

    for (const event of this._events.values()) {
      if (
        event.tileId >= 0 &&
        event !== selfEvent &&
        event.x === x &&
        event.y === y &&
        !event.through
      ) {
        const passage = this.passages[event.tileId] ?? 0;
        if ((passage & bit) !== 0) {
          return false;
        }
        if ((passage & 0x0f) === 0x0f) {
          return false;
        }
        if ((this.priorities[event.tileId] ?? 0) === 0) {
          return true;
        }
      }
    }

    for (const z of [2, 1, 0]) {
      const tileId = this._mapData?.data[z]?.[y]?.[x];
      if (tileId == null) {
        return false;
      }
      const passage = this.passages[tileId] ?? 0;
      if ((passage & bit) !== 0) {
        return false;
      }
      if ((passage & 0x0f) === 0x0f) {
        return false;
      }
      if ((this.priorities[tileId] ?? 0) === 0) {
        return true;
      }
    }

    return true;
  }

  terrainTag(x: number, y: number): number {
    if (this._mapId === 0) {
      return 0;
    }
    for (const z of [2, 1, 0]) {
      const tileId = this._mapData?.data[z]?.[y]?.[x];
      if (tileId == null) {
        return 0;
      }
      const tag = this.terrainTags[tileId] ?? 0;
      if (tag > 0) {
        return tag;
      }
    }
    return 0;
  }

  scrollDown(distance: number): void {
    const max = Math.max(0, (this.height - 15) * 128);
    this.displayY = Math.min(this.displayY + distance, max);
  }

  scrollLeft(distance: number): void {
    this.displayX = Math.max(this.displayX - distance, 0);
  }

  scrollRight(distance: number): void {
    const max = Math.max(0, (this.width - 20) * 128);
    this.displayX = Math.min(this.displayX + distance, max);
  }

  scrollUp(distance: number): void {
    this.displayY = Math.max(this.displayY - distance, 0);
  }

  private _buildEvents(): void {
    this._events.clear();
    const rawEvents = this._mapData?.events ?? [];
    const values = Array.isArray(rawEvents)
      ? rawEvents
      : Object.values(rawEvents);
    for (const eventData of values) {
      const event = new Game_Event(this._mapId, eventData);
      this._events.set(eventData.id, event);
    }
    const badmanEventData = runtimeBadmanEvent(this._mapId);
    if (badmanEventData != null) {
      const eventId = Math.max(0, ...this._events.keys()) + 1;
      const eventData = cloneEventData(badmanEventData, eventId);
      this._events.set(eventId, new Game_Event(this._mapId, eventData));
    }
  }
}
