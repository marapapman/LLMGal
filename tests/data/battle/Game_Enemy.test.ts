import { describe, expect, it } from 'vitest';
import { Game_Enemy } from '../../../src/data/battle/Game_Enemy';
import { RPG_Enemy } from '../../../src/data/rpg/RPG_Enemy';
import enemiesJson from '../../../public/data/Enemies.json';

describe('Game_Enemy', () => {
  it('creates 潘小莲 from real Enemies.json with correct name and HP', () => {
    const data = enemiesJson[1] as NonNullable<typeof enemiesJson[1]>;
    const enemy = new Game_Enemy(new RPG_Enemy(data as Record<string, unknown>));

    expect(enemy.name).toBe('潘小莲');
    expect(enemy.hp).toBe(data.hp);
    expect(enemy.maxhp).toBe(data.maxhp);
    expect(enemy.atk).toBe(data.atk);
    expect(enemy.pdef).toBe(data.pdef);
    expect(enemy.mdef).toBe(data.mdef);
    expect(enemy.dropGold).toBe(data.gold);
    expect(enemy.exp).toBe(data.exp);
  });
});
