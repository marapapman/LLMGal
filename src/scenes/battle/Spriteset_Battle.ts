import { Sprite_Battler } from './Sprite_Battler';
import type { Game_Enemy } from '../../data/battle/Game_Enemy';
import type { Game_Actor } from '../../data/Game_Actor';

export class Spriteset_Battle {
  private readonly _enemySprites: Sprite_Battler[] = [];
  private readonly _actorSprites: Sprite_Battler[] = [];
  private readonly _backgroundName: string;

  constructor(
    enemies: Game_Enemy[],
    actors: Game_Actor[],
    backgroundName = 'BG.png',
  ) {
    this._backgroundName = backgroundName;
    for (let i = 0; i < enemies.length; i++) {
      const sprite = new Sprite_Battler(480, 160 + i * 32);
      this._enemySprites.push(sprite);
    }
    for (let i = 0; i < actors.length; i++) {
      const sprite = new Sprite_Battler(64, 160 + i * 32);
      this._actorSprites.push(sprite);
    }
  }

  get backgroundName(): string {
    return this._backgroundName;
  }

  get enemySprites(): readonly Sprite_Battler[] {
    return this._enemySprites;
  }

  get actorSprites(): readonly Sprite_Battler[] {
    return this._actorSprites;
  }

  update(): void {
    for (const sprite of this._enemySprites) {
      sprite.update();
    }
    for (const sprite of this._actorSprites) {
      sprite.update();
    }
  }
}
