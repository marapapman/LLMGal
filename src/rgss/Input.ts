import { keymap, normalizeKey } from './keymap';

export interface PhaserKeyboardLike {
  on(event: 'keydown' | 'keyup', callback: (event: KeyboardEvent) => void): void;
}

export class Input {
  private current = new Set<string>();
  private previous = new Set<string>();
  private pendingDown: string[] = [];
  private pendingUp: string[] = [];
  private repeatTimers: Record<string, number> = {};

  private readonly repeatDelay = 24;
  private readonly repeatInterval = 6;

  injectKeyDown(code: string): void {
    this.pendingDown.push(code);
  }

  injectKeyUp(code: string): void {
    this.pendingUp.push(code);
  }

  clear(): void {
    this.pendingDown = [];
    this.pendingUp = [];
    this.previous = new Set();
    this.current = new Set();
  }

  bindPhaser(keyboard: PhaserKeyboardLike): void {
    keyboard.on('keydown', (event: KeyboardEvent) => this.injectKeyDown(event.code));
    keyboard.on('keyup', (event: KeyboardEvent) => this.injectKeyUp(event.code));
  }

  update(): void {
    this.previous = new Set(this.current);

    for (const code of this.pendingDown) {
      const symbol = keymap[code];
      if (!symbol) continue;
      if (!this.current.has(symbol)) {
        this.repeatTimers[symbol] = 0;
      }
      this.current.add(symbol);
    }

    for (const code of this.pendingUp) {
      const symbol = keymap[code];
      if (!symbol) continue;
      this.current.delete(symbol);
      delete this.repeatTimers[symbol];
    }

    this.pendingDown = [];
    this.pendingUp = [];

    for (const symbol of this.current) {
      this.repeatTimers[symbol] = (this.repeatTimers[symbol] ?? 0) + 1;
    }
  }

  trigger(key: string): boolean {
    const symbol = normalizeKey(key);
    return this.current.has(symbol) && !this.previous.has(symbol);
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
