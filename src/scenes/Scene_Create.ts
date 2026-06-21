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

interface PhaserText {
  destroy(): void;
  setText(text: string): void;
}

export class Window_Create {
  index = 0;
  phase = 1;
  gender = 0;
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
  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private readonly _registry: SceneRegistry;
  private _createWindow?: Window_Create;
  private _bgSprite?: Sprite;
  private _phaseText?: PhaserText;
  private _nameText?: PhaserText;
  private _attrTexts: PhaserText[] = [];
  private _confirmText?: PhaserText;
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
      this._phaseText = scene.add.text(200, 30, '阶段1：输入名字', {
        fontFamily: 'Arial',
        fontSize: '28px',
        color: '#FFFF00',
      });
      this._nameText = scene.add.text(200, 100, '名字：', {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#FFFFFF',
      });
      const attrNames = ['攻', '防', '精', '敏'];
      for (let i = 0; i < 4; i++) {
        const txt = scene.add.text(200, 150 + i * 40, `${attrNames[i]}：20`, {
          fontFamily: 'Arial',
          fontSize: '24px',
          color: '#FFFFFF',
        });
        this._attrTexts.push(txt);
      }
      this._confirmText = scene.add.text(200, 350, '[确认]', {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#CCCCCC',
      });
      for (let i = 0; i < 5; i++) {
        let y: number;
        if (i === 0) y = 100;
        else if (i < 4) y = 150 + (i - 1) * 40;
        else y = 350;
        const ind = scene.add.text(170, y, '▶', {
          fontFamily: 'Arial',
          fontSize: '20px',
          color: '#FFFF00',
        });
        this._indexIndicators.push(ind);
      }
    }
  }

  update(): void {
    this._createWindow?.update();
    if (!this._createWindow) return;

    const w = this._createWindow;
    const itemMax = w.phase === 1 ? 4 : 5;

    if (this._input.trigger('DOWN')) {
      w.index = (w.index + 1) % itemMax;
    } else if (this._input.trigger('UP')) {
      w.index = (w.index - 1 + itemMax) % itemMax;
    }

    this._syncPhaserUi();

    if (!this._input.trigger('C')) {
      return;
    }

    if (w.phase === 1 && w.index === 3) {
      w.phase = 2;
      w.index = 0;
      this._syncPhaserUi();
      return;
    }

    if (w.phase === 2 && w.index === 4) {
      this.completeCreate();
    }
  }

  private _syncPhaserUi(): void {
    if (!this._createWindow || !isRealPhaserScene(this.phaserScene)) return;
    const w = this._createWindow;
    if (this._phaseText) {
      this._phaseText.setText(w.phase === 1 ? '阶段1：输入名字' : '阶段2：分配属性');
    }
    if (this._nameText) {
      this._nameText.setText(`名字：${w.name || '（未输入）'}`);
    }
    const attrNames = ['攻', '防', '精', '敏'];
    for (let i = 0; i < 4; i++) {
      if (this._attrTexts[i]) {
        this._attrTexts[i].setText(`${attrNames[i]}：${w.base_attr[i]}`);
      }
    }
    const itemMax = w.phase === 1 ? 4 : 5;
    for (let i = 0; i < 5; i++) {
      if (this._indexIndicators[i]) {
        this._indexIndicators[i].setText(i === w.index && i < itemMax ? '▶' : '');
      }
    }
  }

  private completeCreate(): void {
    const window = this._createWindow!;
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
    this._registry.$scene = new Scene_Map(this._registry.graphics, startMapId, startX, startY, this.phaserScene);
  }

  dispose(): void {
    this._createWindow = undefined;
    this._bgSprite?.dispose();
    this._bgSprite = undefined;
    this._phaseText?.destroy();
    this._phaseText = undefined;
    this._nameText?.destroy();
    this._nameText = undefined;
    this._attrTexts.forEach(t => t.destroy());
    this._attrTexts = [];
    this._confirmText?.destroy();
    this._confirmText = undefined;
    this._indexIndicators.forEach(t => t.destroy());
    this._indexIndicators = [];
  }
}
