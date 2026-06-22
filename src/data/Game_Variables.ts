export class Game_Variables {
  public readonly length = 500;
  private readonly _data: number[];

  constructor() {
    this._data = new Array(501).fill(0);
  }

  get(variableId: number): number {
    if (variableId <= 500 && this._data[variableId] != null) {
      return this._data[variableId];
    }
    return 0;
  }

  set(variableId: number, value: number): void {
    if (variableId <= 500) {
      this._data[variableId] = value;
    }
  }

  add(variableId: number, value: number): void {
    this.set(variableId, this.get(variableId) + value);
  }

  sub(variableId: number, value: number): void {
    this.set(variableId, this.get(variableId) - value);
  }

  mul(variableId: number, value: number): void {
    this.set(variableId, this.get(variableId) * value);
  }

  toJSON(): unknown {
    return { data: this._data };
  }

  restore(data: unknown): void {
    const record = data as Record<string, unknown>;
    const saved = record.data as number[] | undefined;
    if (!saved) {
      return;
    }
    for (let i = 0; i < saved.length && i < this._data.length; i++) {
      this._data[i] = saved[i] ?? 0;
    }
  }
}
