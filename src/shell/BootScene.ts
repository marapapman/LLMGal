import Phaser from 'phaser';
import { Input } from '../rgss/Input';
import { Graphics } from '../rgss/Graphics';
import { Scene_Title } from '../scenes/Scene_Title';
import { SceneRegistry } from '../scenes/scene-registry';
import { initGlobals, $game_system, $game_actors, $game_party } from './globals';
import { registerManifestAssets, type Manifest } from './asset-loader';
import manifest from '../../public/data/manifest.json';

export class BootScene extends Phaser.Scene {
  private _registry?: SceneRegistry;

  constructor() {
    super({ key: 'BootScene' });
  }

  get sceneRegistry(): SceneRegistry | undefined {
    return this._registry;
  }

  preload(): void {
    registerManifestAssets(this.load, manifest as Manifest);
  }

  create(): void {
    initGlobals();
    const input = new Input();
    input.bindPhaser(this.input.keyboard!);
    const graphics = new Graphics();
    this._registry = new SceneRegistry(graphics, input);
    const title = new Scene_Title(input, $game_system, this._registry, $game_party, $game_actors, this);
    this._registry.$scene = title;
    this._registry.tick();
  }

  update(): void {
    this._registry?.tick();
  }
}
