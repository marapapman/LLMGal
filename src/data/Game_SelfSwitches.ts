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
}
