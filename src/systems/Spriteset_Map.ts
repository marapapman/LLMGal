import { Bitmap, isRealPhaserScene } from '../rgss/Bitmap';
import { Sprite } from '../rgss/Sprite';
import { Viewport } from '../rgss/Viewport';
import { Game_Map } from '../data/map/Game_Map';
import { $game_player } from '../shell/globals';
import { Sprite_Character } from './Sprite_Character';

interface PhaserLayer {
  setPosition?: (x: number, y: number) => void;
  putTileAt?: (tileId: number, x: number, y: number) => void;
  destroy?: () => void;
}

interface PhaserTilemap {
  addTilesetImage: (
    name: string,
    key?: string,
    tileWidth?: number,
    tileHeight?: number,
    tileMargin?: number,
    tileSpacing?: number,
    gid?: number,
  ) => unknown;
  createLayer: (index: number, tileset: unknown, x: number, y: number) => PhaserLayer;
  createBlankLayer?: (
    name: string,
    tileset: unknown,
    x?: number,
    y?: number,
  ) => PhaserLayer;
  putTileAt?: (tileId: number, x: number, y: number) => void;
}

interface ScrollableLayer {
  setPosition?: (x: number, y: number) => void;
}

interface DisposableLayer {
  destroy?: () => void;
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
    for (const layer of this._layers) {
      const disposable = layer as DisposableLayer | null;
      disposable?.destroy?.();
    }
    this._layers = [];
    this._tilemap = undefined;
  }

  private _createTilemap(): void {
    const data = this._gameMap.data;
    const numLayers = Math.max(3, data.length);
    const mapWidth = this._gameMap.width;
    const mapHeight = this._gameMap.height;

    if (this._scene == null) {
      this._tilemap = undefined;
      for (let i = 0; i < numLayers; i += 1) {
        this._layers.push(null);
      }
      return;
    }

    // Phaser 3 make.tilemap({data}) expects number[][] (single 2D layer),
    // but RMXP data is number[][][] (array of layers). We create a blank
    // tilemap and populate each layer with putTileAt for correct multi-layer
    // support.
    const createBlankTilemap = (
      scene: { make: { tilemap: (config: unknown) => PhaserTilemap } },
    ): void => {
      const blankConfig = {
        tileWidth: 32,
        tileHeight: 32,
        width: mapWidth,
        height: mapHeight,
      };
      this._tilemap = scene.make.tilemap(blankConfig);
      const tilemap = this._tilemap as PhaserTilemap & {
        createBlankLayer?: (
          name: string,
          tileset: unknown,
          x?: number,
          y?: number,
        ) => PhaserLayer;
        putTileAt?: (tileId: number, x: number, y: number) => void;
        addTilesetImage: (
          name: string,
          key?: string,
          tileWidth?: number,
          tileHeight?: number,
          tileMargin?: number,
          tileSpacing?: number,
          gid?: number,
        ) => unknown;
      };
      // RMXP tile IDs for the main tileset start at 384 (tileset E offset).
      const tileset = tilemap.addTilesetImage(
        this._gameMap.tilesetName,
        this._gameMap.tilesetName,
        32,
        32,
        0,
        0,
        384,
      );
      for (let z = 0; z < numLayers; z += 1) {
        const layerData = data[z];
        if (layerData && tilemap.createBlankLayer) {
          const layer = tilemap.createBlankLayer(
            `layer${z}`,
            tileset,
            0,
            0,
          );
          if (layer && typeof layer.putTileAt === 'function') {
            for (let y = 0; y < mapHeight; y += 1) {
              const row = layerData[y];
              if (!row) continue;
              for (let x = 0; x < mapWidth; x += 1) {
                const tileId = row[x];
                if (tileId >= 384) {
                  layer.putTileAt(tileId, x, y);
                }
              }
            }
          }
          this._layers.push(layer);
        } else {
          this._layers.push(null);
        }
      }
    };

    if (isRealPhaserScene(this._scene)) {
      createBlankTilemap(this._scene as unknown as { make: { tilemap: (config: unknown) => PhaserTilemap } });
      return;
    }

    const fallback = this._scene as { make?: { tilemap?: (config: unknown) => PhaserTilemap } } | undefined;
    if (fallback?.make?.tilemap) {
      createBlankTilemap(fallback as unknown as { make: { tilemap: (config: unknown) => PhaserTilemap } });
      return;
    }

    this._tilemap = undefined;
    for (let i = 0; i < numLayers; i += 1) {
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
