import { Bitmap, isRealPhaserScene } from '../rgss/Bitmap';
import { Sprite } from '../rgss/Sprite';
import { Viewport } from '../rgss/Viewport';
import { Game_Map } from '../data/map/Game_Map';
import { $game_player } from '../shell/globals';
import { Sprite_Character } from './Sprite_Character';

interface PhaserTilemap {
  addTilesetImage: (name: string) => unknown;
  createLayer: (index: number, tileset: unknown, x: number, y: number) => unknown;
}

interface PhaserScene {
  make: { tilemap: (config: unknown) => PhaserTilemap };
}

interface ScrollableLayer {
  setPosition?: (x: number, y: number) => void;
}

export class Spriteset_Map {
  private _scene: unknown;
  private _gameMap: Game_Map;
  private _viewport: Viewport;
  private _tilemap: unknown;
  private _layers: unknown[] = [];
  private _characterSprites: Sprite_Character[] = [];
  private _panorama?: Sprite;

  constructor(scene: unknown, gameMap: Game_Map) {
    this._scene = scene;
    this._gameMap = gameMap;
    this._viewport = new Viewport(0, 0, 640, 480, 0);
    this._createTilemap();
    this._createPanorama();
    this._createCharacters();
  }

  get layers(): readonly unknown[] {
    return this._layers;
  }

  get characterSprites(): readonly Sprite_Character[] {
    return this._characterSprites;
  }

  get panorama(): Sprite | undefined {
    return this._panorama;
  }

  update(): void {
    this._updateTilemap();
    this._updatePanorama();
    for (const sprite of this._characterSprites) {
      sprite.update();
    }
  }

  dispose(): void {
    for (const sprite of this._characterSprites) {
      sprite.dispose();
    }
    this._characterSprites = [];
    this._panorama?.dispose();
    this._panorama = undefined;
    this._layers = [];
    this._tilemap = undefined;
  }

  private _createTilemap(): void {
    const data = this._gameMap.data;
    const layerArrays: number[][][] = [];
    for (let z = 0; z < Math.max(3, data.length); z += 1) {
      layerArrays.push(data[z] ?? []);
    }

    const config = {
      data: layerArrays,
      tileWidth: 32,
      tileHeight: 32,
    };

    if (isRealPhaserScene(this._scene)) {
      const scene = this._scene as PhaserScene;
      this._tilemap = scene.make.tilemap(config);
      const tilemap = this._tilemap as PhaserTilemap;
      const tileset = tilemap.addTilesetImage(this._gameMap.tilesetName);
      for (let i = 0; i < layerArrays.length; i += 1) {
        const layer = tilemap.createLayer(i, tileset, 0, 0);
        this._layers.push(layer);
      }
      return;
    }

    const fallback = this._scene as { make?: { tilemap?: (config: unknown) => PhaserTilemap } };
    if (fallback.make?.tilemap) {
      this._tilemap = fallback.make.tilemap(config);
      const tilemap = this._tilemap as PhaserTilemap;
      const tileset = tilemap.addTilesetImage(this._gameMap.tilesetName);
      for (let i = 0; i < layerArrays.length; i += 1) {
        const layer = tilemap.createLayer(i, tileset, 0, 0);
        this._layers.push(layer);
      }
      return;
    }

    this._tilemap = undefined;
    for (let i = 0; i < layerArrays.length; i += 1) {
      this._layers.push(null);
    }
  }

  private _createPanorama(): void {
    const name = this._gameMap.panoramaName;
    if (!name) {
      return;
    }
    const bitmap = new Bitmap(name, this._scene);
    bitmap.hue_change(this._gameMap.panoramaHue);
    this._panorama = new Sprite(this._scene, bitmap);
    this._panorama.z = -1000;
  }

  private _updatePanorama(): void {
    if (!this._panorama) {
      return;
    }
    this._panorama.x = -this._gameMap.displayX / 8;
    this._panorama.y = -this._gameMap.displayY / 8;
  }

  private _updateTilemap(): void {
    const ox = -this._gameMap.displayX / 4;
    const oy = -this._gameMap.displayY / 4;
    for (const layer of this._layers) {
      const l = layer as ScrollableLayer | null;
      if (l && typeof l.setPosition === 'function') {
        l.setPosition(ox, oy);
      }
    }
  }

  private _createCharacters(): void {
    const events = this._gameMap.events;
    const keys = Array.from(events.keys()).sort((a, b) => a - b);
    for (const key of keys) {
      const event = events.get(key);
      if (event) {
        this._characterSprites.push(
          new Sprite_Character(this._scene, event, this._viewport),
        );
      }
    }
    this._characterSprites.push(
      new Sprite_Character(this._scene, $game_player, this._viewport),
    );
  }
}
