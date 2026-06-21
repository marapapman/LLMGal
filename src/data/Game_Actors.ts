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
}
