import { Game_Character } from './Game_Character';
import {
  $game_map,
  $game_player,
  $game_self_switches,
  $game_switches,
  $game_system,
  $game_variables,
} from '../../shell/globals';
import type { EventCommandData, EventPageData, MapEventData } from './Game_Map';

export class Game_Event extends Game_Character {
  public starting = false;
  public erased = false;

  private readonly _mapId: number;
  private readonly _eventData: MapEventData;
  private _page: EventPageData | null = null;
  private _trigger = 0;
  private _list: EventCommandData[] = [];
  private _interpreter: unknown = null;

  constructor(mapId: number, eventData: MapEventData) {
    super();
    this._mapId = mapId;
    this._eventData = eventData;
    this.id = eventData.id;
    this.erased = false;
    this.starting = false;
    this.through = true;
    this.moveto(eventData.x, eventData.y);
    this.refresh();
  }

  get trigger(): number {
    return this._trigger;
  }

  get list(): readonly EventCommandData[] {
    return this._list;
  }

  get page(): EventPageData | null {
    return this._page;
  }

  clearStarting(): void {
    this.starting = false;
  }

  overTrigger(): boolean {
    if (this.characterName !== '' && !this.through) {
      return false;
    }
    if (!$game_map.passable(this._x, this._y, 0)) {
      return false;
    }
    return true;
  }

  start(): void {
    if (this._list.length > 1) {
      this.starting = true;
    }
  }

  erase(): void {
    this.erased = true;
    this.refresh();
  }

  refresh(): void {
    let newPage: EventPageData | null = null;

    if (!this.erased) {
      for (let i = this._eventData.pages.length - 1; i >= 0; i -= 1) {
        const page = this._eventData.pages[i];
        const c = page.condition;
        if (c.switch1_valid && !$game_switches.isOn(c.switch1_id)) {
          continue;
        }
        if (c.switch2_valid && !$game_switches.isOn(c.switch2_id)) {
          continue;
        }
        if (
          c.variable_valid &&
          $game_variables.get(c.variable_id) < c.variable_value
        ) {
          continue;
        }
        if (c.self_switch_valid) {
          const key = `${this._mapId},${this.id},${c.self_switch_ch}`;
          if (!$game_self_switches.get(key)) {
            continue;
          }
        }
        newPage = page;
        break;
      }
    }

    if (newPage === this._page) {
      return;
    }

    this._page = newPage;
    this.clearStarting();

    if (this._page == null) {
      this.tileId = 0;
      this.characterName = '';
      this.characterHue = 0;
      this.moveType = 0;
      this.through = true;
      this._trigger = 0;
      this._list = [];
      this._interpreter = null;
      return;
    }

    const graphic = this._page.graphic;
    this.tileId = graphic.tile_id;
    this.characterName = graphic.character_name;
    this.characterHue = graphic.character_hue;
    if (this._originalDirection !== graphic.direction) {
      this.direction = graphic.direction;
      this._originalDirection = this.direction;
      this._prelockDirection = 0;
    }
    if (this._originalPattern !== graphic.pattern) {
      this.pattern = graphic.pattern;
      this._originalPattern = this.pattern;
    }
    this.opacity = graphic.opacity;
    this.blendType = graphic.blend_type;
    this.moveType = this._page.move_type;
    this.moveSpeed = this._page.move_speed;
    this.moveFrequency = this._page.move_frequency;
    this._moveRoute = this._page.move_route;
    this._moveRouteIndex = 0;
    this.moveRouteForcing = false;
    this.walkAnime = this._page.walk_anime;
    this.stepAnime = this._page.step_anime;
    this.directionFix = this._page.direction_fix;
    this.through = this._page.through;
    this.alwaysOnTop = this._page.always_on_top;
    this._trigger = this._page.trigger;
    this._list = this._page.list;
    this._interpreter = null;

    if (this._trigger === 4) {
      this._interpreter = {};
    }

    this.checkEventTriggerAuto();
  }

  checkEventTriggerTouch(x: number, y: number): boolean {
    const interpreter = $game_system.mapInterpreter;
    if (
      interpreter != null &&
      (interpreter as { running(): boolean }).running()
    ) {
      return false;
    }
    if (
      (this._trigger === 1 || this._trigger === 2) &&
      x === $game_player.x &&
      y === $game_player.y &&
      !this.jumping() &&
      !this.overTrigger()
    ) {
      this.start();
      return true;
    }
    return false;
  }

  checkEventTriggerAuto(): void {
    if (!$game_player) return;
    if (
      (this._trigger === 1 || this._trigger === 2) &&
      this._x === $game_player.x &&
      this._y === $game_player.y &&
      !this.jumping() &&
      this.overTrigger()
    ) {
      this.start();
    }
    if (this._trigger === 2 || this._trigger === 3) {
      this.start();
    }
  }

  update(): void {
    super.update();
    this.checkEventTriggerAuto();
    const interpreter = this._interpreter as
      | { running?(): boolean; setup?(list: unknown, id: number): void; update?(): void }
      | null;
    if (interpreter != null) {
      if (interpreter.running != null && !interpreter.running()) {
        interpreter.setup?.(this._list, this.id);
      }
      interpreter.update?.();
    }
  }
}
