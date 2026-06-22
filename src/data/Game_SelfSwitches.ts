export class Game_SelfSwitches {
  private readonly _data: Record<string, boolean>;

  constructor() {
    this._data = {};
  }

  get(key: string): boolean {
    return this._data[key] === true;
  }

  set(key: string, value: boolean): void {
    this._data[key] = value;
  }

  toJSON(): unknown {
    return { data: this._data };
  }

  restore(data: unknown): void {
    const record = data as Record<string, unknown>;
    for (const key of Object.keys(this._data)) {
      delete this._data[key];
    }
    const saved = record.data as Record<string, boolean> | undefined;
    if (saved) {
      for (const [key, value] of Object.entries(saved)) {
        this._data[key] = value;
      }
    }
  }
}
