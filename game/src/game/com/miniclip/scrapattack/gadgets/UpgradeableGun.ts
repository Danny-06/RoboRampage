// com.miniclip.scrapattack.gadgets.UpgradeableGun
//
// The original overrides only the getter of `ammunition`; ActionScript keeps BaseWeapon's setter. A JavaScript
// accessor defined with a getter alone has no setter, so the setter is written out and calls BaseWeapon's.
import { int, uint } from '../../../../../flash/as3';
import type { MovieClip } from '../../../../../flash/display/MovieClip';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { Gun } from './Gun';

export class UpgradeableGun extends Gun {
  protected _upgradeLevel = 0;

  protected _ammunitionByLevel: number[];

  protected _maxAmmunitionByLevel: number[];

  protected _maxAmmo = 0;

  constructor(param1: CharacterActor, param2: MovieClip | null = null) {
    super(param1, param2);
    this._ammunitionByLevel = [];
    this._ammunitionByLevel[0] = -1;
    this._ammunitionByLevel[1] = -1;
    this._ammunitionByLevel[2] = 0;
    this._ammunitionByLevel[3] = 0;
    this._ammunitionByLevel[4] = 0;
    this._maxAmmunitionByLevel = [];
    this._maxAmmunitionByLevel[0] = -1;
    this._maxAmmunitionByLevel[1] = -1;
    this._maxAmmunitionByLevel[2] = 0;
    this._maxAmmunitionByLevel[3] = 0;
    this._maxAmmunitionByLevel[4] = 0;
  }

  upgradeToLevel(param1: number): boolean {
    param1 = int(param1);
    if (param1 >= this._ammunitionByLevel.length) {
      param1 = this._ammunitionByLevel.length - 1;
    }
    if (this._upgradeLevel <= param1) {
      this._upgradeLevel = uint(param1);
      return true;
    }
    return false;
  }

  protected upgradeGunSettingsCurrLevel(): void {}

  protected override decreaseAmmo(): void {
    if (this._ammunitionByLevel[this._upgradeLevel] != -1) {
      if (--this._ammunitionByLevel[this._upgradeLevel] == 0) {
        this.downgradeToNextLevelWithAmmo();
      }
    }
  }

  protected downgradeToNextLevelWithAmmo(): void {
    while (this._ammunitionByLevel[this._upgradeLevel] == 0 && this._upgradeLevel > 1) {
      this.downgradeLevel();
    }
    this.upgradeGunSettingsCurrLevel();
  }

  private downgradeLevel(): void {
    if (this._upgradeLevel > 1) {
      --this._upgradeLevel;
    }
  }

  getAmmo(param1: number): number {
    return int(this._ammunitionByLevel[param1]);
  }

  getMaxAmmo(param1: number): number {
    return int(this._maxAmmunitionByLevel[param1]);
  }

  get upgradeLevel(): number {
    return this._upgradeLevel;
  }

  override get ammunition(): number {
    return this._ammunitionByLevel[this.upgradeLevel];
  }

  override set ammunition(param1: number) {
    super.ammunition = param1;
  }

  get maxAmmo(): number {
    return this._maxAmmo;
  }
}
