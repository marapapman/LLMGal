import { Game_Character } from './Game_Character';
import {
  $DEBUG,
  $game_actor,
  $game_map,
  $game_party,
  $game_system,
  $game_temp,
  $input,
} from '../../shell/globals';
import systemJson from '../../../public/data/System.json';

const CENTER_X = (320 - 16) * 4;
const CENTER_Y = (240 - 16) * 4;

export class Game_Player extends Game_Character {
  private _encounterCount = 0;

  get encounterCount(): number {
    return this._encounterCount;
  }

  passable(x: number, y: number, d: number): boolean {
    const newX = x + (d === 6 ? 1 : d === 4 ? -1 : 0);
    const newY = y + (d === 2 ? 1 : d === 8 ? -1 : 0);

    if (!$game_map.valid(newX, newY)) {
      return false;
    }
    if ($DEBUG && $input.press('CTRL')) {
      return true;
    }
    return super.passable(x, y, d);
  }

  center(x: number, y: number): void {
    const maxX = Math.max(0, ($game_map.width - 20) * 128);
    const maxY = Math.max(0, ($game_map.height - 15) * 128);
    $game_map.displayX = Math.max(
      0,
      Math.min(x * 128 - CENTER_X, maxX),
    );
    $game_map.displayY = Math.max(
      0,
      Math.min(y * 128 - CENTER_Y, maxY),
    );
  }

  moveto(x: number, y: number): void {
    super.moveto(x, y);
    this.center(x, y);
    this.makeEncounterCount();
  }

  increaseSteps(): void {
    super.increaseSteps();
    if (!this.moveRouteForcing) {
      ($game_party as unknown as { increaseSteps?: () => void }).increaseSteps?.();
    }
  }

  makeEncounterCount(): void {
    if ($game_map.mapId !== 0) {
      const n = $game_map.encounterStep;
      if (n > 0) {
        this._encounterCount =
          Math.floor(Math.random() * n) + Math.floor(Math.random() * n) + 1;
      }
    }
  }

  refresh(): void {
    this.characterName = $game_actor.characterName;
    this.characterHue = 0;
    this.opacity = 255;
    this.blendType = 0;
  }

  checkEventTriggerHere(triggers: number[]): boolean {
    let result = false;
    const interpreter = $game_system.mapInterpreter;
    if (interpreter != null && (interpreter as { running(): boolean }).running()) {
      return result;
    }
    for (const event of $game_map.events.values()) {
      if (
        event.x === this._x &&
        event.y === this._y &&
        triggers.includes(event.trigger)
      ) {
        if (!event.jumping() && event.overTrigger()) {
          event.start();
          result = true;
        }
      }
    }
    return result;
  }

  checkEventTriggerThere(triggers: number[]): boolean {
    let result = false;
    const interpreter = $game_system.mapInterpreter;
    if (interpreter != null && (interpreter as { running(): boolean }).running()) {
      return result;
    }
    const newX =
      this._x + (this.direction === 6 ? 1 : this.direction === 4 ? -1 : 0);
    const newY =
      this._y + (this.direction === 2 ? 1 : this.direction === 8 ? -1 : 0);
    for (const event of $game_map.events.values()) {
      if (
        event.x === newX &&
        event.y === newY &&
        triggers.includes(event.trigger)
      ) {
        if (!event.jumping() && !event.overTrigger()) {
          event.start();
          result = true;
        }
      }
    }
    return result;
  }

  checkEventTriggerTouch(x: number, y: number): boolean {
    let result = false;
    const interpreter = $game_system.mapInterpreter;
    if (interpreter != null && (interpreter as { running(): boolean }).running()) {
      return result;
    }
    for (const event of $game_map.events.values()) {
      if (
        event.x === x &&
        event.y === y &&
        [1, 2].includes(event.trigger)
      ) {
        if (!event.jumping() && !event.overTrigger()) {
          event.start();
          result = true;
        }
      }
    }
    return result;
  }

  update(): void {
    const lastMoving = this.moving();
    if (!this.moving()) {
      this.stepAnime = false;
    }

    const interpreter = $game_system.mapInterpreter;
    const interpreterRunning =
      interpreter != null && (interpreter as { running(): boolean }).running();

    if (
      !this.moving() &&
      !interpreterRunning &&
      !this.moveRouteForcing &&
      !$game_temp.messageWindowShowing
    ) {
      switch ($input.dir4) {
        case 2:
          this.moveDown();
          break;
        case 4:
          this.moveLeft();
          break;
        case 6:
          this.moveRight();
          break;
        case 8:
          this.moveUp();
          break;
      }
    }

    const lastRealX = this._realX;
    const lastRealY = this._realY;
    super.update();

    if (
      this._realY > lastRealY &&
      this._realY - $game_map.displayY > CENTER_Y
    ) {
      $game_map.scrollDown(this._realY - lastRealY);
    }
    if (
      this._realX < lastRealX &&
      this._realX - $game_map.displayX < CENTER_X
    ) {
      $game_map.scrollLeft(lastRealX - this._realX);
    }
    if (
      this._realX > lastRealX &&
      this._realX - $game_map.displayX > CENTER_X
    ) {
      $game_map.scrollRight(this._realX - lastRealX);
    }
    if (
      this._realY < lastRealY &&
      this._realY - $game_map.displayY < CENTER_Y
    ) {
      $game_map.scrollUp(lastRealY - this._realY);
    }

    if (!this.moving()) {
      if (lastMoving) {
        const triggered = this.checkEventTriggerHere([1, 2]);
        if (!triggered && !($DEBUG && $input.press('CTRL'))) {
          if (this._encounterCount > 0) {
            this._encounterCount -= 1;
          }
          if (this._encounterCount <= 0) {
            this._setupEncounter();
          }
        }
      }
      if ($input.trigger('C')) {
        this.checkEventTriggerHere([0]);
        this.checkEventTriggerThere([0, 1, 2]);
      }
    }
  }

  performTransfer(): void {
    if ($game_temp.playerTransferring) {
      $game_map.setup($game_temp.playerNewMapId);
      this.moveto($game_temp.playerNewX, $game_temp.playerNewY);
      if ($game_temp.playerNewDirection > 0) {
        this.direction = $game_temp.playerNewDirection;
      }
      $game_temp.playerTransferring = false;
    }
  }

  private _setupEncounter(): void {
    $game_temp.battleCalling = true;
    $game_temp.battleTroopId = this._chooseEncounterTroop();
    $game_temp.battleCanEscape = true;
    this.makeEncounterCount();
  }

  private _chooseEncounterTroop(): number {
    const encounterList = $game_map.encounterList;
    if (encounterList.length > 0) {
      const entry = encounterList[
        Math.floor(Math.random() * encounterList.length)
      ] as { troop_id?: number };
      return entry.troop_id ?? 0;
    }
    return (systemJson as { test_troop_id?: number }).test_troop_id ?? 3;
  }
}
