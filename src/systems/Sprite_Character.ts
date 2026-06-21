import { Bitmap } from '../rgss/Bitmap';
import { Sprite } from '../rgss/Sprite';
import { Viewport } from '../rgss/Viewport';
import { Game_Character } from '../data/map/Game_Character';
import { $game_map } from '../shell/globals';

const TILE_SIZE = 32;

export class Sprite_Character {
  private _scene: unknown;
  private _viewport?: Viewport;
  private _character: Game_Character;
  private _sprite: Sprite;
  private _tileId = -1;
  private _characterName = '';
  private _characterHue = 0;
  private _cw = 0;
  private _ch = 0;

  constructor(scene: unknown, character: Game_Character, viewport?: Viewport) {
    this._scene = scene;
    this._viewport = viewport;
    this._character = character;
    this._sprite = this._createSprite();
  }

  get sprite(): Sprite {
    return this._sprite;
  }

  update(): void {
    if (
      this._tileId !== this._character.tileId ||
      this._characterName !== this._character.characterName ||
      this._characterHue !== this._character.characterHue
    ) {
      this._tileId = this._character.tileId;
      this._characterName = this._character.characterName;
      this._characterHue = this._character.characterHue;
      this._sprite.dispose();
      this._sprite = this._createSprite();
    }

    this._updateSrcRect();
    this._sprite.x = this._character.screenX();
    this._sprite.y = this._character.screenY();
    this._sprite.z = this._character.screenZ(this._ch);
    this._sprite.opacity = this._character.opacity;
    this._sprite.visible = !this._character.transparent;
    this._sprite.bush_depth = this._character.bushDepth();
    this._sprite.applyAll();
  }

  dispose(): void {
    this._sprite.dispose();
  }

  private _createSprite(): Sprite {
    const bitmap = this._createBitmap();
    const sprite = new Sprite(this._scene, bitmap, this._viewport);
    if (this._tileId >= 384) {
      sprite.ox = TILE_SIZE / 2;
      sprite.oy = TILE_SIZE;
    } else if (this._characterName !== '') {
      sprite.ox = this._cw / 2;
      sprite.oy = this._ch;
    }
    return sprite;
  }

  private _createBitmap(): Bitmap {
    if (this._tileId >= 384) {
      this._cw = TILE_SIZE;
      this._ch = TILE_SIZE;
      const bitmap = new Bitmap(this._tilesetName(), this._scene);
      bitmap.hue_change(this._characterHue);
      return bitmap;
    }
    if (this._characterName !== '') {
      const bitmap = new Bitmap(this._characterName, this._scene);
      this._cw = Math.floor(bitmap.width / 4);
      this._ch = Math.floor(bitmap.height / 4);
      bitmap.hue_change(this._characterHue);
      return bitmap;
    }
    this._cw = 0;
    this._ch = 0;
    return new Bitmap(1, 1);
  }

  private _tilesetName(): string {
    return $game_map?.tilesetName ?? '';
  }

  private _updateSrcRect(): void {
    if (this._tileId === 0 && this._characterName !== '') {
      const sx = this._character.pattern * this._cw;
      const sy = ((this._character.direction - 2) / 2) * this._ch;
      this._sprite.src_rect.set(sx, sy, this._cw, this._ch);
      return;
    }
    if (this._tileId >= 384) {
      const index = this._tileId - 384;
      const cols = Math.max(1, Math.floor(this._sprite.bitmap.width / TILE_SIZE));
      const sx = (index % cols) * TILE_SIZE;
      const sy = Math.floor(index / cols) * TILE_SIZE;
      this._sprite.src_rect.set(sx, sy, TILE_SIZE, TILE_SIZE);
      return;
    }
    this._sprite.src_rect.set(
      0,
      0,
      this._sprite.bitmap.width,
      this._sprite.bitmap.height,
    );
  }
}
