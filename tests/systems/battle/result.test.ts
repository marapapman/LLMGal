import { describe, expect, it } from 'vitest';
import { Game_Troop } from '../../../src/data/battle/Game_Troop';
import { Game_Enemy } from '../../../src/data/battle/Game_Enemy';
import { Game_Party } from '../../../src/data/Game_Party';
import { Game_Actors } from '../../../src/data/Game_Actors';
import { RPG_Enemy } from '../../../src/data/rpg/RPG_Enemy';
import {
  calcExp,
  calcGold,
  applyResult,
} from '../../../src/systems/battle/result';
import actorsJson from '../../../public/data/Actors.json';
import coreJson from '../../../public/data/GmudCore.json';

describe('battle result', () => {
  it('sums exp and gold from a troop', () => {
    const enemy = new Game_Enemy(
      new RPG_Enemy({ hp: 1, maxhp: 1, exp: 100, gold: 50 }),
    );
    const troop = new Game_Troop();
    (troop as unknown as { enemies: Game_Enemy[] }).enemies = [enemy];

    expect(calcExp(troop)).toBe(100);
    expect(calcGold(troop)).toBe(50);
  });

  it('applies result to party', () => {
    const actors = new Game_Actors(actorsJson as never, coreJson);
    const party = new Game_Party(actors);
    party.addActor(1);

    const enemy = new Game_Enemy(
      new RPG_Enemy({ hp: 1, maxhp: 1, exp: 5000, gold: 100 }),
    );
    const troop = new Game_Troop();
    (troop as unknown as { enemies: Game_Enemy[] }).enemies = [enemy];

    const beforeGold = party.gold;
    const result = applyResult(troop, party);

    expect(party.gold).toBe(beforeGold + 100);
    expect(result.reward.exp).toBe(5000);
  });
});
