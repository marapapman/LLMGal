import { Scene } from './Scene';
import { Input } from '../rgss/Input';
import { Game_System } from '../data/Game_System';
import { Game_Party } from '../data/Game_Party';
import { Game_Actors } from '../data/Game_Actors';
import { SceneRegistry } from './scene-registry';
import { Scene_Map } from './Scene_Map';
import { Bitmap, isRealPhaserScene } from '../rgss/Bitmap';
import { Sprite } from '../rgss/Sprite';
import systemJson from '../../public/data/System.json';

const REQUIRED_ATTR_SUM = 80;
const MAX_NAME_LENGTH = 8;
const ITEM_COUNT = 6;
const ITEM_START_Y = 100;
const ITEM_SPACING = 40;

interface PhaserText {
  destroy(): void;
  setText(text: string): void;
}

export class Window_Create {
  index = 0;
  base_attr = [20, 20, 20, 20];
  name = '';

  get attr_sum(): number {
    return this.base_attr.reduce((sum, value) => sum + value, 0);
  }

  update(): void {
    // Visual refresh would happen here.
  }
}

export class Scene_Create extends Scene {
  static readonly sceneName = 'Scene_Create';

  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private readonly _registry: SceneRegistry;
  private _createWindow?: Window_Create;
  private _bgSprite?: Sprite;
  private _itemTexts: PhaserText[] = [];
  private _indexIndicators: PhaserText[] = [];

  constructor(input: Input, system: Game_System, party: Game_Party, actors: Game_Actors, registry: SceneRegistry, phaserScene?: unknown) {
    super(phaserScene);
    this._input = input;
    this._system = system;
    this._party = party;
    this._actors = actors;
    this._registry = registry;
  }

  get createWindow(): Window_Create {
    if (!this._createWindow) {
      throw new Error('create window has not been created');
    }
    return this._createWindow;
  }

  start(): void {
    this._createWindow = new Window_Create();
    this._createWindow.index = 0;
    if (isRealPhaserScene(this.phaserScene)) {
      const scene = this.phaserScene as { add: { image: (x: number, y: number, key: string) => PhaserText; text: (x: number, y: number, content: string, style?: Record<string, unknown>) => PhaserText } };
      const bgBitmap = new Bitmap('BG', this.phaserScene);
      this._bgSprite = new Sprite(this.phaserScene, bgBitmap);
      this._bgSprite.x = 0;
      this._bgSprite.y = 0;
      const labels = this._buildLabels();
      for (let i = 0; i < ITEM_COUNT; i++) {
        const y = ITEM_START_Y + i * ITEM_SPACING;
        const txt = scene.add.text(200, y, labels[i], {
          fontFamily: 'Arial',
          fontSize: '24px',
          color: '#FFFFFF',
        });
        this._itemTexts.push(txt);
        const ind = scene.add.text(170, y, i === 0 ? '▶' : '', {
          fontFamily: 'Arial',
          fontSize: '20px',
          color: '#FFFF00',
        });
        this._indexIndicators.push(ind);
      }
    }
  }

  update(): void {
    this._input.update();
    this._createWindow?.update();
    if (!this._createWindow) return;

    const w = this._createWindow;

    if (this._input.trigger('DOWN')) {
      w.index = (w.index + 1) % ITEM_COUNT;
    } else if (this._input.trigger('UP')) {
      w.index = (w.index - 1 + ITEM_COUNT) % ITEM_COUNT;
    }

    if (w.index === 0) {
      this._updateNameInput(w);
    } else if (w.index >= 1 && w.index <= 4) {
      this._updateAttributeInput(w);
    }

    this._syncPhaserUi();

    if (w.index === 5 && this._input.trigger('C')) {
      this.completeCreate();
    }
  }

  private _buildLabels(): [string, string, string, string, string, string] {
    const w = this._createWindow;
    const name = w?.name ? w.name : '（未输入）';
    return [
      `名字：${name}`,
      `攻：${w?.base_attr[0] ?? 20}`,
      `防：${w?.base_attr[1] ?? 20}`,
      `精：${w?.base_attr[2] ?? 20}`,
      `敏：${w?.base_attr[3] ?? 20}`,
      '[确认]',
    ];
  }

  private _updateNameInput(w: Window_Create): void {
    for (let i = 0; i < 26; i++) {
      const code = `Key${String.fromCharCode(65 + i)}`;
      if (this._input.triggerRaw(code) && w.name.length < MAX_NAME_LENGTH) {
        w.name += String.fromCharCode(65 + i);
      }
    }
    if (this._input.trigger('BACKSPACE')) {
      w.name = w.name.slice(0, -1);
    }
  }

  private _updateAttributeInput(w: Window_Create): void {
    const attrIndex = w.index - 1;
    if (this._input.trigger('LEFT')) {
      w.base_attr[attrIndex] = Math.max(0, w.base_attr[attrIndex] - 1);
    } else if (this._input.trigger('RIGHT')) {
      w.base_attr[attrIndex] = w.base_attr[attrIndex] + 1;
    }
  }

  private _syncPhaserUi(): void {
    if (!this._createWindow || !isRealPhaserScene(this.phaserScene)) return;
    const w = this._createWindow;
    const labels = this._buildLabels();
    for (let i = 0; i < ITEM_COUNT; i++) {
      if (this._itemTexts[i]) {
        this._itemTexts[i].setText(labels[i]);
      }
      if (this._indexIndicators[i]) {
        this._indexIndicators[i].setText(i === w.index ? '▶' : '');
      }
    }
  }

  private completeCreate(): void {
    const window = this._createWindow!;
    if (window.name.length === 0) {
      return;
    }
    if (window.attr_sum !== REQUIRED_ATTR_SUM) {
      return;
    }
    const actor = this._actors.get(1);
    if (!actor) {
      return;
    }
    actor.name = window.name;
    this._party.addActor(1);
    this._system.bgmPlay(null);
    const sys = systemJson as Record<string, unknown>;
    const startMapId = (sys.start_map_id as number) ?? 1;
    const startX = (sys.start_x as number) ?? 0;
    const startY = (sys.start_y as number) ?? 0;
    this._registry.$scene = new Scene_Map(this._registry.graphics, startMapId, startX, startY, this.phaserScene, this._registry);
  }

  dispose(): void {
    this._createWindow = undefined;
    this._bgSprite?.dispose();
    this._bgSprite = undefined;
    this._itemTexts.forEach(t => t.destroy());
    this._itemTexts = [];
    this._indexIndicators.forEach(t => t.destroy());
    this._indexIndicators = [];
  }
}
