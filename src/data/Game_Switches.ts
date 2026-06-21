export class Game_Switches {
  public readonly length = 500;
  private readonly _data: boolean[];

  constructor() {
    this._data = new Array(501).fill(false);
  }

  get(switchId: number): boolean {
    if (switchId <= 500 && this._data[switchId] != null) {
      return this._data[switchId];
    }
    return false;
  }

  set(switchId: number, value: boolean): void {
    if (switchId <= 500) {
      this._data[switchId] = value;
    }
  }

  isOn(switchId: number): boolean {
    return this.get(switchId);
  }
}
