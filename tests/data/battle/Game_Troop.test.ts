import { describe, expect, it } from 'vitest';
import { Game_Troop } from '../../../src/data/battle/Game_Troop';
import { RPG_Enemy } from '../../../src/data/rpg/RPG_Enemy';
import enemiesJson from '../../../public/data/Enemies.json';
import troopsJson from '../../../public/data/Troops.json';

describe('Game_Troop', () => {
  it('sets up from troop 1 and calculates gold/exp totals', () => {
    const templates = enemiesJson.map((e) => (e ? new RPG_Enemy(e as Record<string, unknown>) : null));
    const troop = new Game_Troop(templates);
    troop.setup(1, troopsJson as unknown[]);

    expect(troop.enemies.length).toBeGreaterThan(0);
    expect(troop.goldTotal).toBeGreaterThan(0);
    expect(troop.expTotal).toBeGreaterThan(0);
    expect(troop.pages.length).toBeGreaterThan(0);
  });
});
