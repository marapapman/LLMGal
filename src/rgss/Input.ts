import { keymap, normalizeKey } from './keymap';

export interface PhaserKeyboardLike {
  on(event: 'keydown' | 'keyup', callback: (event: KeyboardEvent) => void): void;
}

export class Input {
  private current = new Set<string>();
  private triggeredKeys = new Set<string>();
  private rawTriggeredKeys = new Set<string>();
  private currentRaw = new Set<string>();
  private pendingDown: string[] = [];
  private pendingUp: string[] = [];
  private repeatTimers: Record<string, number> = {};

  private readonly repeatDelay = 24;
  private readonly repeatInterval = 6;

  injectKeyDown(code: string): void {
    this.pendingDown.push(code);
    const sym = keymap[code];
    if (sym && !this.current.has(sym)) {
      this.triggeredKeys.add(sym);
    }
    if (!this.currentRaw.has(code)) {
      this.rawTriggeredKeys.add(code);
    }
  }

  injectKeyUp(code: string): void {
    this.pendingUp.push(code);
  }

  clear(): void {
    this.pendingDown = [];
    this.pendingUp = [];
    this.current = new Set();
    this.currentRaw = new Set();
    this.triggeredKeys = new Set();
    this.rawTriggeredKeys = new Set();
  }

  bindPhaser(keyboard: PhaserKeyboardLike): void {
    console.error('DEBUG bindPhaser called, keyboard:', !!keyboard, 'has on:', !!keyboard?.on);
    keyboard.on('keydown', (event: KeyboardEvent) => this.injectKeyDown(event.code));
    keyboard.on('keyup', (event: KeyboardEvent) => this.injectKeyUp(event.code));
  }

  update(): void {
    for (const code of this.pendingDown) {
      const symbol = keymap[code];
      if (symbol) {
        if (!this.current.has(symbol)) {
          this.repeatTimers[symbol] = 0;
        }
        this.current.add(symbol);
      }
      if (!this.currentRaw.has(code)) {
        this.repeatTimers[code] = 0;
      }
      this.currentRaw.add(code);
    }

    for (const code of this.pendingUp) {
      const symbol = keymap[code];
      if (symbol) {
        this.current.delete(symbol);
        delete this.repeatTimers[symbol];
      }
      this.currentRaw.delete(code);
      delete this.repeatTimers[code];
    }

    this.pendingDown = [];
    this.pendingUp = [];

    for (const symbol of this.current) {
      this.repeatTimers[symbol] = (this.repeatTimers[symbol] ?? 0) + 1;
    }
    for (const code of this.currentRaw) {
      this.repeatTimers[code] = (this.repeatTimers[code] ?? 0) + 1;
    }
  }

  trigger(key: string): boolean {
    const symbol = normalizeKey(key);
    if (this.triggeredKeys.has(symbol)) {
      this.triggeredKeys.delete(symbol);
      return true;
    }
    return false;
  }

  press(key: string): boolean {
    return this.current.has(normalizeKey(key));
  }

  repeat(key: string): boolean {
    const symbol = normalizeKey(key);
    if (!this.current.has(symbol)) return false;
    const t = this.repeatTimers[symbol] ?? 0;
    if (t === 0) return true;
    if (t < this.repeatDelay) return false;
    return (t - this.repeatDelay) % this.repeatInterval === 0;
  }

  triggerRaw(code: string): boolean {
    if (this.rawTriggeredKeys.has(code)) {
      this.rawTriggeredKeys.delete(code);
      return true;
    }
    return false;
  }

  pressRaw(code: string): boolean {
    return this.currentRaw.has(code);
  }

  get dir4(): number {
    const up = this.current.has('UP');
    const down = this.current.has('DOWN');
    const left = this.current.has('LEFT');
    const right = this.current.has('RIGHT');

    if (down && !up) return 2;
    if (up && !down) return 8;
    if (left && !right) return 4;
    if (right && !left) return 6;
    return 0;
  }

  get dir8(): number {
    const up = this.current.has('UP');
    const down = this.current.has('DOWN');
    const left = this.current.has('LEFT');
    const right = this.current.has('RIGHT');

    if (up && left) return 7;
    if (up && right) return 9;
    if (down && left) return 1;
    if (down && right) return 3;
    return this.dir4;
  }
}
