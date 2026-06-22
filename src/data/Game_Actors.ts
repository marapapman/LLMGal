import { Game_Actor, type ActorData } from './Game_Actor';

const MAX_ACTOR_ID = 999;

export class Game_Actors {
  private readonly _actorsData: (ActorData | null)[];
  private readonly _coreData: unknown;
  private readonly _cache: (Game_Actor | undefined)[] = [];

  constructor(actorsData: (ActorData | null)[], coreData?: unknown) {
    this._actorsData = actorsData;
    this._coreData = coreData;
  }

  get(id: number): Game_Actor | null {
    if (id > MAX_ACTOR_ID || id < 1) {
      return null;
    }
    const data = this._actorsData[id];
    if (!data) {
      return null;
    }
    if (!this._cache[id]) {
      this._cache[id] = new Game_Actor(data, this._coreData);
    }
    return this._cache[id];
  }

  toJSON(): unknown {
    const states: Record<number, unknown> = {};
    for (let i = 1; i < this._cache.length; i++) {
      const actor = this._cache[i];
      if (actor) {
        states[i] = actor.toJSON();
      }
    }
    return { states };
  }

  restore(data: unknown): void {
    const record = data as Record<string, unknown>;
    const states = record.states as Record<number, Record<string, unknown>> | undefined;
    if (!states) {
      return;
    }
    for (const [idStr, state] of Object.entries(states)) {
      const id = Number(idStr);
      const actor = this.get(id);
      if (actor) {
        actor.restore(state);
        this._cache[id] = actor;
      }
    }
  }
}
