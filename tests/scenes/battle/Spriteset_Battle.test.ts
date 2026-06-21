import { describe, expect, it } from 'vitest';
import { Spriteset_Battle } from '../../../src/scenes/battle/Spriteset_Battle';
import { Sprite_Battler } from '../../../src/scenes/battle/Sprite_Battler';

describe('Spriteset_Battle', () => {
  it('creates enemy and actor sprites', () => {
    const spriteset = new Spriteset_Battle([], []);

    expect(spriteset.enemySprites.length).toBe(0);
    expect(spriteset.actorSprites.length).toBe(0);
  });
});

describe('Sprite_Battler', () => {
  it('blinks and updates opacity', () => {
    const sprite = new Sprite_Battler();

    sprite.blink();
    sprite.update();

    expect(sprite.opacity).toBeLessThan(1);

    sprite.stopBlink();
    expect(sprite.opacity).toBe(1);
  });
});
