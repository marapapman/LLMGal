import { Scene } from './Scene';
import { Input } from '../rgss/Input';
import { Game_System } from '../data/Game_System';
import { Game_Party } from '../data/Game_Party';
import { Game_Actors } from '../data/Game_Actors';
import { Scene_Create } from './Scene_Create';
import { SceneRegistry } from './scene-registry';
import { Bitmap, isRealPhaserScene } from '../rgss/Bitmap';
import { Sprite } from '../rgss/Sprite';

interface PhaserText {
  destroy(): void;
}

export class Scene_Begin extends Scene {
  static readonly sceneName = 'Scene_Begin';

  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private _backgroundVisible = false;
  private _storyText = '';
  private _bgSprite?: Sprite;
  private _storyTextObj?: PhaserText;
  private _promptTextObj?: PhaserText;

  constructor(input: Input, system: Game_System, registry: SceneRegistry, party: Game_Party, actors: Game_Actors, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._system = system;
    this._registry = registry;
    this._party = party;
    this._actors = actors;
  }

  get backgroundVisible(): boolean {
    return this._backgroundVisible;
  }

  get storyText(): string {
    return this._storyText;
  }

  start(): void {
    this._backgroundVisible = true;
    this._storyText = '很久很久以前……';
    if (isRealPhaserScene(this.phaserScene)) {
      const scene = this.phaserScene as { add: { image: (x: number, y: number, key: string) => PhaserText; text: (x: number, y: number, content: string, style?: Record<string, unknown>) => PhaserText } };
      const bgBitmap = new Bitmap('BG', this.phaserScene);
      this._bgSprite = new Sprite(this.phaserScene, bgBitmap);
      this._bgSprite.x = 0;
      this._bgSprite.y = 0;
      this._storyTextObj = scene.add.text(200, 150, this._storyText, {
        fontFamily: 'Arial',
        fontSize: '32px',
        color: '#FFFFFF',
      });
      this._promptTextObj = scene.add.text(200, 400, '按确认键继续', {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#CCCCCC',
      });
    }
  }

  update(): void {
    this._input.update();
    if (this._input.trigger('C')) {
      this._registry.$scene = new Scene_Create(this._input, this._system, this._party, this._actors, this._registry, this.phaserScene);
    }
  }

  dispose(): void {
    this._backgroundVisible = false;
    this._storyText = '';
    this._bgSprite?.dispose();
    this._bgSprite = undefined;
    this._storyTextObj?.destroy();
    this._storyTextObj = undefined;
    this._promptTextObj?.destroy();
    this._promptTextObj = undefined;
  }
}
