export interface EquipItem {
  id: number;
  atk?: number;
  def?: number;
  spi?: number;
  agi?: number;
}

export interface ActorData {
  id?: number;
  name?: string;
  character_name?: string;
  class_id?: number;
  initial_level?: number;
  final_level?: number;
  exp_basis?: number;
  exp_inflation?: number;
  parameters?: number[][];
  weapon_id?: number;
}

const MAX_EXP = 4_294_967_295;

export class Game_Actor {
  readonly id: number;
  name: string;
  readonly characterName: string;
  readonly classId: number;

  private readonly _parameters: number[][];
  private readonly _finalLevel: number;
  private readonly _expBasis: number;
  private readonly _expInflation: number;
  private readonly _equips: (EquipItem | null)[] = [null, null, null, null, null];

  private _level: number;
  private _exp: number;
  private _maxhp = 0;
  private _maxsp = 0;
  private _atk = 0;
  private _def = 0;
  private _spi = 0;
  private _agi = 0;

  constructor(actorData: ActorData, coreData?: unknown) {
    void coreData;

    this.id = actorData.id ?? 0;
    this.name = actorData.name ?? '';
    this.characterName = actorData.character_name ?? '';
    this.classId = actorData.class_id ?? 0;

    this._parameters = actorData.parameters?.length ? actorData.parameters : [[0, 0, 0, 0, 0, 0]];
    this._finalLevel =
      (actorData.final_level ?? 0) > 1 ? actorData.final_level! : this._parameters.length - 1;
    this._expBasis = actorData.exp_basis ?? 30;
    this._expInflation = actorData.exp_inflation ?? 30;

    this._level = Math.max(1, actorData.initial_level ?? 1);
    this._exp = 0;

    this.refreshParams();
  }

  get level(): number {
    return this._level;
  }

  get exp(): number {
    return this._exp;
  }

  get maxhp(): number {
    return this._maxhp;
  }

  get maxsp(): number {
    return this._maxsp;
  }

  get atk(): number {
    return this._atk + this.equipParam('atk');
  }

  get def(): number {
    return this._def + this.equipParam('def');
  }

  get spi(): number {
    return this._spi + this.equipParam('spi');
  }

  get agi(): number {
    return this._agi + this.equipParam('agi');
  }

  gainExp(amount: number): void {
    this._exp = Math.max(0, Math.min(this._exp + amount, MAX_EXP));
    while (
      this._level < this._finalLevel &&
      this._exp >= this.expForLevel(this._level + 1)
    ) {
      this.levelUp();
    }
  }

  expForLevel(level: number): number {
    if (level <= 1) return 0;
    return Math.floor(this._expBasis * (level - 1) ** (1 + this._expInflation / 200));
  }

  levelUp(): void {
    if (this._level >= this._finalLevel) {
      return;
    }
    this._level += 1;
    this.refreshParams();
  }

  equip(slotIndex: number, item: EquipItem | null): void {
    if (slotIndex < 0 || slotIndex >= this._equips.length) {
      return;
    }
    this._equips[slotIndex] = item;
  }

  unequip(slotIndex: number): void {
    this.equip(slotIndex, null);
  }

  private refreshParams(): void {
    const row = this._parameters[this._level] ?? this._parameters[1] ?? this._parameters[0] ?? [
        0, 0, 0, 0, 0, 0,
      ];

    this._maxhp = row[0] ?? 0;
    this._maxsp = row[1] ?? 0;
    this._def = row[3] ?? 0;
    this._spi = row[4] ?? 0;
    this._agi = row[5] ?? 0;

    // The placeholder actor data has a flat attack column, so a small per-level
    // growth is added to ensure leveling up actually raises attack power.
    this._atk = (row[2] ?? 0) + (this._level - 1);
  }

  private equipParam(key: keyof EquipItem): number {
    return this._equips.reduce((sum, item) => sum + (item?.[key] ?? 0), 0);
  }
}
