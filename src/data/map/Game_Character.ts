import {
  $game_map,
  $game_player,
  $game_switches,
} from '../../shell/globals';
import type { MoveCommandData, MoveRouteData } from './Game_Map';

export class Game_Character {
  public id = 0;
  public tileId = 0;
  public characterName = '';
  public characterHue = 0;
  public opacity = 255;
  public blendType = 0;
  public direction = 2;
  public pattern = 0;
  public moveRouteForcing = false;
  public through = false;
  public transparent = false;
  public animationId = 0;
  public moveType = 0;
  public moveSpeed = 4;
  public moveFrequency = 6;
  public walkAnime = true;
  public stepAnime = false;
  public directionFix = false;
  public alwaysOnTop = false;

  protected _x = 0;
  protected _y = 0;
  protected _realX = 0;
  protected _realY = 0;

  protected _originalDirection = 2;
  protected _originalPattern = 0;
  protected _moveRoute: MoveRouteData | null = null;
  protected _moveRouteIndex = 0;
  protected _originalMoveRoute: MoveRouteData | null = null;
  protected _originalMoveRouteIndex = 0;

  protected _animeCount = 0;
  protected _stopCount = 0;
  protected _jumpCount = 0;
  protected _jumpPeak = 0;
  protected _waitCount = 0;
  protected _locked = false;
  protected _prelockDirection = 0;
  protected _starting = false;

  get x(): number {
    return this._x;
  }

  get y(): number {
    return this._y;
  }

  get realX(): number {
    return this._realX;
  }

  get realY(): number {
    return this._realY;
  }

  get animeCount(): number {
    return this._animeCount;
  }

  moving(): boolean {
    return this._realX !== this._x * 128 || this._realY !== this._y * 128;
  }

  jumping(): boolean {
    return this._jumpCount > 0;
  }

  straighten(): void {
    if (this.walkAnime || this.stepAnime) {
      this.pattern = 0;
    }
    this._animeCount = 0;
    this._prelockDirection = 0;
  }

  forceMoveRoute(moveRoute: MoveRouteData): void {
    if (this._originalMoveRoute == null) {
      this._originalMoveRoute = this._moveRoute;
      this._originalMoveRouteIndex = this._moveRouteIndex;
    }
    this._moveRoute = moveRoute;
    this._moveRouteIndex = 0;
    this.moveRouteForcing = true;
    this._prelockDirection = 0;
    this._waitCount = 0;
    this.moveTypeCustom();
  }

  setMoveRoute(moveRoute: MoveRouteData): void {
    this._moveRoute = moveRoute;
    this._moveRouteIndex = 0;
  }

  passable(x: number, y: number, d: number): boolean {
    const newX = x + (d === 6 ? 1 : d === 4 ? -1 : 0);
    const newY = y + (d === 2 ? 1 : d === 8 ? -1 : 0);

    if (!$game_map.valid(newX, newY)) {
      return false;
    }
    if (this.through) {
      return true;
    }
    if (!$game_map.passable(x, y, d, this)) {
      return false;
    }
    if (!$game_map.passable(newX, newY, 10 - d)) {
      return false;
    }

    for (const event of $game_map.events.values()) {
      if (event.x === newX && event.y === newY) {
        if (!event.through) {
          if ((this as unknown) !== $game_player) {
            return false;
          }
          if (event.characterName !== '') {
            return false;
          }
        }
      }
    }

    if ($game_player.x === newX && $game_player.y === newY) {
      if (!$game_player.through) {
        if (this.characterName !== '') {
          return false;
        }
      }
    }

    return true;
  }

  lock(): void {
    if (this._locked) {
      return;
    }
    this._prelockDirection = this.direction;
    this.turnTowardPlayer();
    this._locked = true;
  }

  isLocked(): boolean {
    return this._locked;
  }

  unlock(): void {
    if (!this._locked) {
      return;
    }
    this._locked = false;
    if (!this.directionFix && this._prelockDirection !== 0) {
      this.direction = this._prelockDirection;
    }
  }

  moveto(x: number, y: number): void {
    const mapWidth = $game_map?.width ?? 1;
    const mapHeight = $game_map?.height ?? 1;
    this._x = x % mapWidth;
    this._y = y % mapHeight;
    this._realX = this._x * 128;
    this._realY = this._y * 128;
    this._prelockDirection = 0;
  }

  screenX(): number {
    return Math.floor((this._realX - $game_map.displayX + 3) / 4) + 16;
  }

  screenY(): number {
    let y = Math.floor((this._realY - $game_map.displayY + 3) / 4) + 32;
    const n =
      this._jumpCount >= this._jumpPeak
        ? this._jumpCount - this._jumpPeak
        : this._jumpPeak - this._jumpCount;
    return y - Math.floor((this._jumpPeak * this._jumpPeak - n * n) / 2);
  }

  screenZ(height = 0): number {
    if (this.alwaysOnTop) {
      return 999;
    }
    const z = Math.floor((this._realY - $game_map.displayY + 3) / 4) + 32;
    if (this.tileId > 0) {
      return z + ($game_map.priorities[this.tileId] ?? 0) * 32;
    }
    return z + (height > 32 ? 31 : 0);
  }

  bushDepth(): number {
    if (this.tileId > 0 || this.alwaysOnTop) {
      return 0;
    }
    if (this._jumpCount === 0 && $game_map.terrainTag(this._x, this._y) === 12) {
      return 12;
    }
    return 0;
  }

  terrainTag(): number {
    return $game_map.terrainTag(this._x, this._y);
  }

  update(): void {
    if (this.jumping()) {
      this.updateJump();
    } else if (this.moving()) {
      this.updateMove();
    } else {
      this.updateStop();
    }

    if (this._animeCount > 14 - this.moveSpeed * 2) {
      if (this.stepAnime || this._stopCount === 0) {
        this.pattern = (this.pattern + 1) % 4;
      }
      this._animeCount = 0;
    }

    if (this._waitCount > 0) {
      this._waitCount -= 1;
      return;
    }

    if (this.moveRouteForcing) {
      this.moveTypeCustom();
      return;
    }

    if (this._starting || this.isLocked()) {
      return;
    }

    const threshold = (40 - this.moveFrequency * 2) * (6 - this.moveFrequency);
    if (this._stopCount > threshold) {
      switch (this.moveType) {
        case 1:
          this.moveTypeRandom();
          break;
        case 2:
          this.moveTypeTowardPlayer();
          break;
        case 3:
          this.moveTypeCustom();
          break;
      }
    }
  }

  updateJump(): void {
    this._jumpCount -= 1;
    this._realX = Math.floor(
      (this._realX * this._jumpCount + this._x * 128) / (this._jumpCount + 1),
    );
    this._realY = Math.floor(
      (this._realY * this._jumpCount + this._y * 128) / (this._jumpCount + 1),
    );
  }

  updateMove(): void {
    const distance = 2 ** this.moveSpeed;
    if (this._y * 128 > this._realY) {
      this._realY = Math.min(this._realY + distance, this._y * 128);
    }
    if (this._x * 128 < this._realX) {
      this._realX = Math.max(this._realX - distance, this._x * 128);
    }
    if (this._x * 128 > this._realX) {
      this._realX = Math.min(this._realX + distance, this._x * 128);
    }
    if (this._y * 128 < this._realY) {
      this._realY = Math.max(this._realY - distance, this._y * 128);
    }
    if (this.walkAnime || this.stepAnime) {
      this._animeCount += 1.5;
    }
  }

  updateStop(): void {
    if (this.stepAnime) {
      this._animeCount += 1.5;
    } else if (this.pattern !== this._originalPattern) {
      this._animeCount += 1.5;
    }
    if (!this._starting && !this.isLocked()) {
      this._stopCount += 1.5;
    }
  }

  moveTypeRandom(): void {
    switch (Math.floor(Math.random() * 6)) {
      case 0:
      case 1:
      case 2:
      case 3:
        this.moveRandom();
        break;
      case 4:
        this.moveForward();
        break;
      case 5:
        this._stopCount = 0;
        break;
    }
  }

  moveTypeTowardPlayer(): void {
    const sx = this._x - $game_player.x;
    const sy = this._y - $game_player.y;
    if (sx + sy >= 20) {
      this.moveRandom();
      return;
    }
    switch (Math.floor(Math.random() * 6)) {
      case 0:
      case 1:
      case 2:
      case 3:
        this.moveTowardPlayer();
        break;
      case 4:
        this.moveRandom();
        break;
      case 5:
        this.moveForward();
        break;
    }
  }

  moveTypeCustom(): void {
    if (this.jumping() || this.moving()) {
      return;
    }
    if (this._moveRoute == null) {
      return;
    }

    while (this._moveRouteIndex < this._moveRoute.list.length) {
      const command = this._moveRoute.list[this._moveRouteIndex];

      if (command.code === 0) {
        if (this._moveRoute.repeat) {
          this._moveRouteIndex = 0;
        } else {
          if (this.moveRouteForcing) {
            this.moveRouteForcing = false;
            this._moveRoute = this._originalMoveRoute;
            this._moveRouteIndex = this._originalMoveRouteIndex;
            this._originalMoveRoute = null;
          }
          this._stopCount = 0;
        }
        return;
      }

      if (command.code <= 14) {
        this.executeMoveCommand(command.code);
        if (
          !this._moveRoute.skippable &&
          !this.moving() &&
          !this.jumping()
        ) {
          return;
        }
        this._moveRouteIndex += 1;
        return;
      }

      if (command.code === 15) {
        this._waitCount = (command.parameters[0] as number) * 2 - 1;
        this._moveRouteIndex += 1;
        return;
      }

      if (command.code >= 16 && command.code <= 26) {
        this.executeTurnCommand(command.code);
        this._moveRouteIndex += 1;
        return;
      }

      if (command.code >= 27) {
        this.executeOtherCommand(command);
        this._moveRouteIndex += 1;
      }
    }
  }

  protected executeMoveCommand(code: number): void {
    switch (code) {
      case 1:
        this.moveDown();
        break;
      case 2:
        this.moveLeft();
        break;
      case 3:
        this.moveRight();
        break;
      case 4:
        this.moveUp();
        break;
      case 5:
        this.moveLowerLeft();
        break;
      case 6:
        this.moveLowerRight();
        break;
      case 7:
        this.moveUpperLeft();
        break;
      case 8:
        this.moveUpperRight();
        break;
      case 9:
        this.moveRandom();
        break;
      case 10:
        this.moveTowardPlayer();
        break;
      case 11:
        this.moveAwayFromPlayer();
        break;
      case 12:
        this.moveForward();
        break;
      case 13:
        this.moveBackward();
        break;
      case 14: {
        const params = this._moveRoute!.list[this._moveRouteIndex].parameters;
        this.jump((params[0] as number) ?? 0, (params[1] as number) ?? 0);
        break;
      }
    }
  }

  protected executeTurnCommand(code: number): void {
    switch (code) {
      case 16:
        this.turnDown();
        break;
      case 17:
        this.turnLeft();
        break;
      case 18:
        this.turnRight();
        break;
      case 19:
        this.turnUp();
        break;
      case 20:
        this.turnRight90();
        break;
      case 21:
        this.turnLeft90();
        break;
      case 22:
        this.turn180();
        break;
      case 23:
        this.turnRightOrLeft90();
        break;
      case 24:
        this.turnRandom();
        break;
      case 25:
        this.turnTowardPlayer();
        break;
      case 26:
        this.turnAwayFromPlayer();
        break;
    }
  }

  protected executeOtherCommand(command: MoveCommandData): void {
    switch (command.code) {
      case 27:
        $game_switches.set(command.parameters[0] as number, true);
        $game_map.needRefresh = true;
        break;
      case 28:
        $game_switches.set(command.parameters[0] as number, false);
        $game_map.needRefresh = true;
        break;
      case 29:
        this.moveSpeed = command.parameters[0] as number;
        break;
      case 30:
        this.moveFrequency = command.parameters[0] as number;
        break;
      case 31:
        this.walkAnime = true;
        break;
      case 32:
        this.walkAnime = false;
        break;
      case 33:
        this.stepAnime = true;
        break;
      case 34:
        this.stepAnime = false;
        break;
      case 35:
        this.directionFix = true;
        break;
      case 36:
        this.directionFix = false;
        break;
      case 37:
        this.through = true;
        break;
      case 38:
        this.through = false;
        break;
      case 39:
        this.alwaysOnTop = true;
        break;
      case 40:
        this.alwaysOnTop = false;
        break;
      case 41: {
        const params = command.parameters;
        this.tileId = 0;
        this.characterName = params[0] as string;
        this.characterHue = params[1] as number;
        const newDirection = params[2] as number;
        if (this._originalDirection !== newDirection) {
          this.direction = newDirection;
          this._originalDirection = this.direction;
          this._prelockDirection = 0;
        }
        const newPattern = params[3] as number;
        if (this._originalPattern !== newPattern) {
          this.pattern = newPattern;
          this._originalPattern = this.pattern;
        }
        break;
      }
      case 42:
        this.opacity = command.parameters[0] as number;
        break;
      case 43:
        this.blendType = command.parameters[0] as number;
        break;
    }
  }

  increaseSteps(): void {
    this._stopCount = 0;
  }

  moveDown(turnEnabled = true): void {
    if (turnEnabled) {
      this.turnDown();
    }
    if (this.passable(this._x, this._y, 2)) {
      this.turnDown();
      this._y += 1;
      this.increaseSteps();
    } else {
      this.checkEventTriggerTouch(this._x, this._y + 1);
      this.stepAnime = true;
    }
  }

  moveLeft(turnEnabled = true): void {
    if (turnEnabled) {
      this.turnLeft();
    }
    if (this.passable(this._x, this._y, 4)) {
      this.turnLeft();
      this._x -= 1;
      this.increaseSteps();
    } else {
      this.checkEventTriggerTouch(this._x - 1, this._y);
      this.stepAnime = true;
    }
  }

  moveRight(turnEnabled = true): void {
    if (turnEnabled) {
      this.turnRight();
    }
    if (this.passable(this._x, this._y, 6)) {
      this.turnRight();
      this._x += 1;
      this.increaseSteps();
    } else {
      this.checkEventTriggerTouch(this._x + 1, this._y);
      this.stepAnime = true;
    }
  }

  moveUp(turnEnabled = true): void {
    if (turnEnabled) {
      this.turnUp();
    }
    if (this.passable(this._x, this._y, 8)) {
      this.turnUp();
      this._y -= 1;
      this.increaseSteps();
    } else {
      this.checkEventTriggerTouch(this._x, this._y - 1);
      this.stepAnime = true;
    }
  }

  moveLowerLeft(): void {
    if (!this.directionFix) {
      this.direction =
        this.direction === 6 ? 4 : this.direction === 8 ? 2 : this.direction;
    }
    if (
      (this.passable(this._x, this._y, 2) &&
        this.passable(this._x, this._y + 1, 4)) ||
      (this.passable(this._x, this._y, 4) &&
        this.passable(this._x - 1, this._y, 2))
    ) {
      this._x -= 1;
      this._y += 1;
      this.increaseSteps();
    }
  }

  moveLowerRight(): void {
    if (!this.directionFix) {
      this.direction =
        this.direction === 4 ? 6 : this.direction === 8 ? 2 : this.direction;
    }
    if (
      (this.passable(this._x, this._y, 2) &&
        this.passable(this._x, this._y + 1, 6)) ||
      (this.passable(this._x, this._y, 6) &&
        this.passable(this._x + 1, this._y, 2))
    ) {
      this._x += 1;
      this._y += 1;
      this.increaseSteps();
    }
  }

  moveUpperLeft(): void {
    if (!this.directionFix) {
      this.direction =
        this.direction === 6 ? 4 : this.direction === 2 ? 8 : this.direction;
    }
    if (
      (this.passable(this._x, this._y, 8) &&
        this.passable(this._x, this._y - 1, 4)) ||
      (this.passable(this._x, this._y, 4) &&
        this.passable(this._x - 1, this._y, 8))
    ) {
      this._x -= 1;
      this._y -= 1;
      this.increaseSteps();
    }
  }

  moveUpperRight(): void {
    if (!this.directionFix) {
      this.direction =
        this.direction === 4 ? 6 : this.direction === 2 ? 8 : this.direction;
    }
    if (
      (this.passable(this._x, this._y, 8) &&
        this.passable(this._x, this._y - 1, 6)) ||
      (this.passable(this._x, this._y, 6) &&
        this.passable(this._x + 1, this._y, 8))
    ) {
      this._x += 1;
      this._y -= 1;
      this.increaseSteps();
    }
  }

  moveRandom(): void {
    switch (Math.floor(Math.random() * 4)) {
      case 0:
        this.moveDown(false);
        break;
      case 1:
        this.moveLeft(false);
        break;
      case 2:
        this.moveRight(false);
        break;
      case 3:
        this.moveUp(false);
        break;
    }
  }

  moveTowardPlayer(): void {
    const sx = this._x - $game_player.x;
    const sy = this._y - $game_player.y;
    if (sx === 0 && sy === 0) {
      return;
    }
    let absSx = Math.abs(sx);
    let absSy = Math.abs(sy);
    if (absSx === absSy) {
      if (Math.random() < 0.5) {
        absSx += 1;
      } else {
        absSy += 1;
      }
    }
    if (absSx > absSy) {
      sx > 0 ? this.moveLeft() : this.moveRight();
      if (!this.moving() && sy !== 0) {
        sy > 0 ? this.moveUp() : this.moveDown();
      }
    } else {
      sy > 0 ? this.moveUp() : this.moveDown();
      if (!this.moving() && sx !== 0) {
        sx > 0 ? this.moveLeft() : this.moveRight();
      }
    }
  }

  moveAwayFromPlayer(): void {
    const sx = this._x - $game_player.x;
    const sy = this._y - $game_player.y;
    if (sx === 0 && sy === 0) {
      return;
    }
    let absSx = Math.abs(sx);
    let absSy = Math.abs(sy);
    if (absSx === absSy) {
      if (Math.random() < 0.5) {
        absSx += 1;
      } else {
        absSy += 1;
      }
    }
    if (absSx > absSy) {
      sx > 0 ? this.moveRight() : this.moveLeft();
      if (!this.moving() && sy !== 0) {
        sy > 0 ? this.moveDown() : this.moveUp();
      }
    } else {
      sy > 0 ? this.moveDown() : this.moveUp();
      if (!this.moving() && sx !== 0) {
        sx > 0 ? this.moveRight() : this.moveLeft();
      }
    }
  }

  moveForward(): void {
    switch (this.direction) {
      case 2:
        this.moveDown(false);
        break;
      case 4:
        this.moveLeft(false);
        break;
      case 6:
        this.moveRight(false);
        break;
      case 8:
        this.moveUp(false);
        break;
    }
  }

  moveBackward(): void {
    const lastDirectionFix = this.directionFix;
    this.directionFix = true;
    switch (this.direction) {
      case 2:
        this.moveUp(false);
        break;
      case 4:
        this.moveRight(false);
        break;
      case 6:
        this.moveLeft(false);
        break;
      case 8:
        this.moveDown(false);
        break;
    }
    this.directionFix = lastDirectionFix;
  }

  jump(xPlus: number, yPlus: number): void {
    if (xPlus !== 0 || yPlus !== 0) {
      if (Math.abs(xPlus) > Math.abs(yPlus)) {
        xPlus < 0 ? this.turnLeft() : this.turnRight();
      } else {
        yPlus < 0 ? this.turnUp() : this.turnDown();
      }
    }
    const newX = this._x + xPlus;
    const newY = this._y + yPlus;
    if ((xPlus === 0 && yPlus === 0) || this.passable(newX, newY, 0)) {
      this.straighten();
      this._x = newX;
      this._y = newY;
      const distance = Math.round(Math.sqrt(xPlus * xPlus + yPlus * yPlus));
      this._jumpPeak = 10 + distance - this.moveSpeed;
      this._jumpCount = this._jumpPeak * 2;
      this._stopCount = 0;
    }
  }

  turnDown(): void {
    if (!this.directionFix) {
      this.direction = 2;
      this._stopCount = 0;
    }
  }

  turnLeft(): void {
    if (!this.directionFix) {
      this.direction = 4;
      this._stopCount = 0;
    }
  }

  turnRight(): void {
    if (!this.directionFix) {
      this.direction = 6;
      this._stopCount = 0;
    }
  }

  turnUp(): void {
    if (!this.directionFix) {
      this.direction = 8;
      this._stopCount = 0;
    }
  }

  turnRight90(): void {
    switch (this.direction) {
      case 2:
        this.turnLeft();
        break;
      case 4:
        this.turnUp();
        break;
      case 6:
        this.turnDown();
        break;
      case 8:
        this.turnRight();
        break;
    }
  }

  turnLeft90(): void {
    switch (this.direction) {
      case 2:
        this.turnRight();
        break;
      case 4:
        this.turnDown();
        break;
      case 6:
        this.turnUp();
        break;
      case 8:
        this.turnLeft();
        break;
    }
  }

  turn180(): void {
    switch (this.direction) {
      case 2:
        this.turnUp();
        break;
      case 4:
        this.turnRight();
        break;
      case 6:
        this.turnLeft();
        break;
      case 8:
        this.turnDown();
        break;
    }
  }

  turnRightOrLeft90(): void {
    if (Math.random() < 0.5) {
      this.turnRight90();
    } else {
      this.turnLeft90();
    }
  }

  turnRandom(): void {
    switch (Math.floor(Math.random() * 4)) {
      case 0:
        this.turnUp();
        break;
      case 1:
        this.turnRight();
        break;
      case 2:
        this.turnLeft();
        break;
      case 3:
        this.turnDown();
        break;
    }
  }

  turnTowardPlayer(): void {
    const sx = this._x - $game_player.x;
    const sy = this._y - $game_player.y;
    if (sx === 0 && sy === 0) {
      return;
    }
    if (Math.abs(sx) > Math.abs(sy)) {
      sx > 0 ? this.turnLeft() : this.turnRight();
    } else {
      sy > 0 ? this.turnUp() : this.turnDown();
    }
  }

  turnAwayFromPlayer(): void {
    const sx = this._x - $game_player.x;
    const sy = this._y - $game_player.y;
    if (sx === 0 && sy === 0) {
      return;
    }
    if (Math.abs(sx) > Math.abs(sy)) {
      sx > 0 ? this.turnRight() : this.turnLeft();
    } else {
      sy > 0 ? this.turnDown() : this.turnUp();
    }
  }

  turnTo(direction: number): void {
    if (!this.directionFix) {
      this.direction = direction;
      this._stopCount = 0;
    }
  }

  checkEventTriggerTouch(_x: number, _y: number): boolean {
    // Hook for Game_Player / Game_Event overrides
    void _x;
    void _y;
    return false;
  }
}
