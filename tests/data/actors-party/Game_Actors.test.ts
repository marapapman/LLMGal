import { describe, expect, it } from 'vitest';
import { Game_Actors } from '../../../src/data/Game_Actors';
import actorsJson from '../../../public/data/Actors.json';

describe('Game_Actors', () => {
  it('returns null for invalid actor ids', () => {
    const actors = new Game_Actors(actorsJson);

    expect(actors.get(0)).toBeNull();
    expect(actors.get(1000)).toBeNull();
  });

  it('lazily creates the same Game_Actor instance for a given id', () => {
    const actors = new Game_Actors(actorsJson);

    const first = actors.get(1);
    const second = actors.get(1);
    const template = actorsJson[1];

    expect(first).not.toBeNull();
    expect(first).toBe(second);
    expect(template).not.toBeNull();
    expect(first?.name).toBe(template!.name);
  });
});
