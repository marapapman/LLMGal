import { Scene } from './Scene';
import { Input } from '../rgss/Input';
import { Game_System } from '../data/Game_System';
import { Game_Party } from '../data/Game_Party';
import { Game_Actors } from '../data/Game_Actors';
import { Scene_Create } from './Scene_Create';
import { SceneRegistry } from './scene-registry';

export class Scene_Begin extends Scene {
  private readonly _input: Input;
  private readonly _system: Game_System;
  private readonly _registry: SceneRegistry;
  private readonly _party: Game_Party;
  private readonly _actors: Game_Actors;
  private _backgroundVisible = false;
  private _storyText = '';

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
  }

  update(): void {
    if (this._input.trigger('C')) {
      this._registry.$scene = new Scene_Create(this._input, this._system, this._party, this._actors, this._registry, this.phaserScene);
    }
  }

  dispose(): void {
    this._backgroundVisible = false;
    this._storyText = '';
  }
}
