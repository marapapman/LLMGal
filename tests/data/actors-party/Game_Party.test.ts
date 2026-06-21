import { describe, expect, it } from 'vitest';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Actors } from '../../../src/data/Game_Actors';
import actorsJson from '../../../public/data/Actors.json';

describe('Game_Party', () => {
  it('gains and loses gold', () => {
    const party = new Game_Party();

    party.gainGold(500);
    expect(party.gold).toBe(500);

    party.gainGold(100);
    expect(party.gold).toBe(600);

    party.loseGold(100);
    expect(party.gold).toBe(500);
  });

  it('gains and loses items by id', () => {
    const party = new Game_Party();

    expect(party.itemNumber(1)).toBe(0);

    party.gainItem(1, 3);
    expect(party.itemNumber(1)).toBe(3);

    party.loseItem(1, 3);
    expect(party.itemNumber(1)).toBe(0);
  });

  it('adds and removes actors', () => {
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);

    expect(party.actors.length).toBe(0);

    party.addActor(1);
    expect(party.actors.length).toBe(1);

    party.removeActor(1);
    expect(party.actors.length).toBe(0);
  });

  it('distributes exp to every party member', () => {
    const actors = new Game_Actors(actorsJson);
    const party = new Game_Party(actors);

    party.addActor(1);
    party.gainExp(120);

    expect(party.actors[0]?.exp).toBe(120);
  });
});
