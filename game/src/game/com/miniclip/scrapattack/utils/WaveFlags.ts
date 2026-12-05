// com.miniclip.scrapattack.utils.WaveFlags
import { uint } from '../../../../../flash/as3';

export class WaveFlags {
  static readonly WEAPONS_BITS_MINIGUN = 1;

  static readonly WEAPONS_BITS_BAZOOKA = 2;

  static readonly WEAPONS_BITS_FLAMETHROWER = 4;

  static readonly WEAPONS_BITS_TAZER = 8;

  static readonly WEAPONS_BITS_ALL = 15;

  static readonly ENEMY_BITS_INSANE_SAW = 1;

  static readonly ENEMY_BITS_BLIMP = 2;

  static readonly ENEMY_BITS_CRAZY_GUN = 4;

  static readonly ENEMY_BITS_DRONE_BOPPER_INSANE_SAW = 8;

  static readonly ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN = 16;

  static readonly ENEMY_BITS_JUNK_ENEMY = 32;

  static readonly ENEMY_BITS_ALL = 63;

  enemyBits = 0;

  enemyLevels: number[];

  weaponsBits = 0;

  healthPack = false;

  constructor(param1 = 63, param2: number[] | null = null, param3 = 15, param4 = false) {
    // The original's parameters are uint: coerced at the call (trap 1).
    this.enemyBits = uint(param1);
    if (param2) {
      this.enemyLevels = param2;
    } else {
      this.enemyLevels = this.getDefaultEnemyLevels();
    }
    this.weaponsBits = uint(param3);
    this.healthPack = param4;
  }

  private getDefaultEnemyLevels(): number[] {
    const _loc1_: number[] = [];
    _loc1_.push(5);
    _loc1_.push(5);
    _loc1_.push(5);
    _loc1_.push(5);
    _loc1_.push(5);
    return _loc1_;
  }
}
