// com.miniclip.scrapattack.utils.WaveCreator
//
// _enemiesHealth, a Dictionary keyed by enemy bit, is a Map. Wave item details are the untyped objects the
// original builds inline (WaveDetails).
import { int, uint } from '../../../../../flash/as3';
import type { GameMessage } from '../../box2dgame/events/GameMessage';
import { SoundMessage } from '../../box2dgame/events/SoundMessage';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import { Wave } from '../../gameutils/waves/Wave';
import { WaveItem, type WaveDetails } from '../../gameutils/waves/WaveItem';
import { WaveTypes } from '../../gameutils/waves/WaveTypes';
import { ActorIDs } from '../actors/ActorIDs';
import { GlobalSettings } from '../GlobalSettings';
import { WaveFlags } from './WaveFlags';

export class WaveCreator {
  private _enemiesHealth: Map<number, number>;

  private _weaponDamageUnits: number[];

  private _junkTypes: string[];

  constructor() {
    this._enemiesHealth = new Map();
    this._enemiesHealth.set(WaveFlags.ENEMY_BITS_INSANE_SAW, GlobalSettings.insaneSawDefaultHealth);
    this._enemiesHealth.set(WaveFlags.ENEMY_BITS_BLIMP, GlobalSettings.blimpDefaultHealth);
    this._enemiesHealth.set(WaveFlags.ENEMY_BITS_CRAZY_GUN, GlobalSettings.crazyGunDefaultHealth);
    this._enemiesHealth.set(
      WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW,
      50 + GlobalSettings.insaneSawDefaultHealth,
    );
    this._enemiesHealth.set(
      WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN,
      50 + GlobalSettings.crazyGunDefaultHealth,
    );
    this._enemiesHealth.set(WaveFlags.ENEMY_BITS_JUNK_ENEMY, 10);
    this._weaponDamageUnits = [];
    this._weaponDamageUnits[ActorIDs.WEAPON_MINIGUN] = 500;
    this._weaponDamageUnits[ActorIDs.WEAPON_BAZOOKA] = 500;
    this._weaponDamageUnits[ActorIDs.WEAPON_FLAMETHROWER] = 500;
    this._weaponDamageUnits[ActorIDs.WEAPON_TAZER] = 500;
    this._junkTypes = [
      'junkMonkey',
      'junkMonsterTruck',
      'junkAgeOfSpeed',
      'junkJetSki',
      'junkMotocross',
      'airShow',
    ];
  }

  createWaitingWave(): Wave {
    const _loc1_ = new Wave(WaveTypes.TIMED, 1000, [], 0);
    const _loc2_ = new WaveItem(500, ActorIDs.CRATE, {}, false);
    _loc1_.items!.push(_loc2_);
    return _loc1_;
  }

  createJunkWave(param1: number): Wave {
    const _loc2_ = new Wave(WaveTypes.TIMED, 0, [], 0);
    _loc2_.items!.push(
      new WaveItem(
        0,
        'text',
        {
          duration: 2,
          title: 'Junk drop!',
        },
        false,
      ),
    );
    let _loc3_ = 2;
    const _loc4_ = 2;
    let _loc6_ = 0;
    while (_loc6_ < param1) {
      // Unused in the original (it still draws a random number).
      void (0.3 + Math.random() * 0.5);
      _loc2_.items!.push(this.createRandomJunkItem(_loc3_ * 1000, false));
      _loc3_ += _loc4_ * Math.random();
      _loc6_++;
    }
    _loc2_.duration = int(_loc3_ * 1000);
    return _loc2_;
  }

  private createRandomJunkItem(param1: number, param2: boolean): WaveItem {
    const _loc3_ = Math.floor(Math.random() * this._junkTypes.length);
    return new WaveItem(
      uint(param1),
      'actor',
      {
        actor: ActorIDs.JUNK,
        type: this._junkTypes[_loc3_],
      },
      param2,
    );
  }

  createBossWave(param1: number, param2: string, param3: number, param4 = false): Wave {
    // The original's parameters are int and uint: coerced at the call, before the budget is worked out (trap 1).
    param1 = int(param1);
    param3 = uint(param3);
    const _loc5_ = 200 + param1 * 40;
    const _loc6_ = new Wave(WaveTypes.NORMAL, 0, [], 0);
    _loc6_.items!.push(new WaveItem(0, WaveItem.TYPE_SOUND, { id: 'BossFightTheme' }, false));
    _loc6_.items!.push(new WaveItem(900, WaveItem.TYPE_SOUND, { id: 'VoiceHeavyEnemyAttacking' }, false));
    _loc6_.items!.push(
      new WaveItem(
        1000,
        WaveItem.TYPE_TEXT,
        {
          duration: 2,
          title: 'HEAVY ENEMY\nATTACKING!',
        },
        false,
      ),
    );
    if (param4) {
      _loc6_.items!.push(
        new WaveItem(
          2000,
          'actor',
          {
            actor: ActorIDs.HEALTH_PACK,
            x: 0.5,
          },
          false,
        ),
      );
    }
    _loc6_.items!.push(
      new WaveItem(
        4000,
        'actor',
        {
          actor: ActorIDs.BOSS,
          x: 0.5,
          level: param1,
          weapons: param2,
        },
        true,
      ),
    );
    this.addRandomWeaponsToWave(_loc6_, param1, _loc5_, 3, param3, true, 3);
    return _loc6_;
  }

  createSuccessWave(param1: string): Wave {
    const _loc2_ = new TextMessage(3, param1, '');
    const _loc3_ = this.createMessageWave(_loc2_, 6000);
    _loc3_.items!.push(new WaveItem(500, WaveItem.TYPE_SOUND, { id: 'VoiceAwesome' }, false));
    _loc3_.items!.push(
      new WaveItem(
        5000,
        WaveItem.TYPE_ACTOR,
        {
          actor: ActorIDs.HEALTH_PACK,
          x: 0.5,
        },
        false,
      ),
    );
    return _loc3_;
  }

  createMessageWave(param1: GameMessage, param2: number): Wave {
    const _loc3_ = new Wave(WaveTypes.TIMED, param2, [], 0);
    let _loc4_ = '';
    if (param1 instanceof TextMessage) {
      _loc4_ = WaveItem.TYPE_TEXT;
    }
    if (param1 instanceof SoundMessage) {
      _loc4_ = WaveItem.TYPE_SOUND;
    }
    const _loc5_: Record<string, unknown> = {};
    switch (_loc4_) {
      case WaveItem.TYPE_TEXT: {
        const m = param1 as TextMessage;
        _loc5_.title = m.title;
        _loc5_.subtitle = m.subtitle;
        _loc5_.duration = m.duration;
        break;
      }
      case WaveItem.TYPE_SOUND: {
        const m = param1 as SoundMessage;
        _loc5_.action = 'start';
        _loc5_.duration = m.duration;
        _loc5_.delay = m.delay;
        _loc5_.id = m.id;
      }
    }
    _loc3_.items!.push(new WaveItem(0, _loc4_, _loc5_, false));
    return _loc3_;
  }

  createRandomWave(param1: number, param2: WaveFlags): Wave {
    const _loc3_ = param2.enemyBits;
    const _loc4_ = param2.weaponsBits;
    const _loc5_ = param2.enemyLevels;
    const _loc6_ = 200 + param1 * 50;
    const _loc7_ = 200 + param1 * 40;
    const _loc8_ = new Wave(WaveTypes.NORMAL, 0, [], 0);
    let _loc9_ = 0;
    if (param2.healthPack) {
      _loc8_.items!.push(
        new WaveItem(
          _loc9_ * 1000,
          'actor',
          {
            actor: ActorIDs.HEALTH_PACK,
            x: 0.5,
          },
          false,
        ),
      );
      _loc9_ += 3;
    }
    _loc9_ = this.addRandomWeaponsToWave(_loc8_, param1, _loc7_, 0, _loc4_);
    this.addRandomEnemiesToWave(_loc8_, param1, _loc6_, _loc9_, _loc3_, _loc5_);
    return _loc8_;
  }

  private addRandomEnemiesToWave(
    param1: Wave,
    param2: number,
    param3: number,
    param4: number,
    param5: number,
    param6: number[],
  ): void {
    let _loc7_: WaveDetails = null;
    let _loc17_ = NaN;
    let _loc18_ = NaN;
    let _loc19_ = 0;
    let _loc20_ = NaN;
    let _loc21_ = NaN;
    const _loc8_ = 5;
    const _loc9_ = 1;
    let _loc11_ = _loc8_ - param2 * 0.1;
    _loc11_ = Math.max(_loc11_, _loc9_);
    let _loc14_ = param4;
    const _loc15_: number[] = [];
    if (param5 & WaveFlags.ENEMY_BITS_BLIMP) {
      _loc15_.push(WaveFlags.ENEMY_BITS_BLIMP);
      _loc15_.push(WaveFlags.ENEMY_BITS_BLIMP);
    }
    if (param5 & WaveFlags.ENEMY_BITS_INSANE_SAW) {
      _loc15_.push(WaveFlags.ENEMY_BITS_INSANE_SAW);
      _loc15_.push(WaveFlags.ENEMY_BITS_INSANE_SAW);
    }
    if (param5 & WaveFlags.ENEMY_BITS_CRAZY_GUN) {
      _loc15_.push(WaveFlags.ENEMY_BITS_CRAZY_GUN);
    }
    if (param5 & WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW) {
      _loc15_.push(WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW);
    }
    if (param5 & WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN) {
      _loc15_.push(WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN);
    }
    if (param5 & WaveFlags.ENEMY_BITS_JUNK_ENEMY) {
      _loc15_.push(WaveFlags.ENEMY_BITS_JUNK_ENEMY);
    }
    let _loc16_ = 0;
    while (param3 > 0) {
      _loc17_ = Math.round(Math.random() * (_loc15_.length - 1));
      _loc18_ = _loc15_[_loc17_];
      _loc19_ = 5;
      _loc20_ = Math.random() > 0.5 ? 1 : 0;
      switch (_loc18_) {
        case WaveFlags.ENEMY_BITS_INSANE_SAW:
          _loc19_ = int(param6[4]);
          _loc7_ = {
            actor: ActorIDs.INSANE_SAW,
            x: _loc20_,
            level: _loc19_,
            required: true,
          };
          break;
        case WaveFlags.ENEMY_BITS_BLIMP:
          _loc19_ = int(param6[3]);
          _loc7_ = {
            actor: ActorIDs.BLIMP,
            x: _loc20_,
            level: _loc19_,
            required: true,
          };
          break;
        case WaveFlags.ENEMY_BITS_CRAZY_GUN:
          _loc19_ = int(param6[2]);
          _loc7_ = {
            actor: ActorIDs.CRAZY_GUN,
            x: _loc20_,
            level: _loc19_,
            required: true,
          };
          break;
        case WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW:
          _loc19_ = int(param6[1]);
          _loc7_ = {
            actor: ActorIDs.DRONE_BOPPER,
            x: _loc20_,
            required: true,
            level: _loc19_,
            cargo: {
              details: {
                actor: ActorIDs.INSANE_SAW,
                level: _loc19_,
                required: true,
              },
            },
          };
          break;
        case WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN:
          _loc19_ = int(param6[0]);
          _loc7_ = {
            actor: ActorIDs.DRONE_BOPPER,
            x: _loc20_,
            required: true,
            level: _loc19_,
            cargo: {
              details: {
                actor: ActorIDs.CRAZY_GUN,
                level: _loc19_,
                required: true,
              },
            },
          };
          break;
        case WaveFlags.ENEMY_BITS_JUNK_ENEMY:
          _loc21_ = Math.floor(Math.random() * this._junkTypes.length);
          _loc7_ = {
            actor: ActorIDs.JUNK,
            type: this._junkTypes[_loc21_],
            required: true,
          };
      }
      param1.items!.push(new WaveItem(_loc14_ * 1000, 'actor', _loc7_, Boolean(_loc7_!.required)));
      param3 -= this._enemiesHealth.get(_loc18_)!;
      _loc16_ = uint(_loc16_ + 1);
      _loc14_ += Math.random() * (1.5 * _loc11_);
    }
  }

  getEnemyLevelsFromString(param1: string): number[] {
    let _loc5_ = 0;
    const _loc2_: number[] = [];
    const _loc3_ = uint(param1.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = uint(Number(param1.charAt(_loc4_)));
      _loc2_.push(_loc5_);
      _loc4_++;
    }
    return _loc2_;
  }

  private addRandomWeaponsToWave(
    param1: Wave,
    param2: number,
    param3: number,
    param4: number,
    param5: number,
    param6 = true,
    param7 = 0.5,
  ): number {
    let _loc9_: number[] | null = null;
    let _loc10_: WaveDetails = null;
    let _loc11_ = NaN;
    let _loc12_ = 0;
    let _loc13_ = 0;
    let _loc14_ = NaN;
    let _loc16_ = 0;
    let _loc8_ = param4;
    if (param5 > 0) {
      _loc9_ = [];
      if (param5 & WaveFlags.WEAPONS_BITS_MINIGUN) {
        _loc9_.push(ActorIDs.WEAPON_MINIGUN);
      }
      if (param5 & WaveFlags.WEAPONS_BITS_BAZOOKA) {
        _loc9_.push(ActorIDs.WEAPON_BAZOOKA);
      }
      if (param5 & WaveFlags.WEAPONS_BITS_FLAMETHROWER) {
        _loc9_.push(ActorIDs.WEAPON_FLAMETHROWER);
      }
      if (param5 & WaveFlags.WEAPONS_BITS_TAZER) {
        _loc9_.push(ActorIDs.WEAPON_TAZER);
      }
      _loc12_ = 0;
      _loc13_ = uint(param1.items!.length);
      _loc8_ += 2;
      while (param3 > 0) {
        _loc11_ = Math.round(Math.random() * (_loc9_.length - 1));
        _loc10_ = {
          actor: ActorIDs.WEAPON_UPGRADE,
          x: 0.5,
          weaponID: _loc9_[_loc11_],
        };
        param1.items!.push(new WaveItem(_loc8_ * 1000, 'actor', _loc10_, false));
        // As the original: indexed by the position in _loc9_, not by the weapon id (all four are 500).
        param3 -= this._weaponDamageUnits[_loc11_];
        _loc12_ = uint(_loc12_ + 1);
        _loc8_ += param7;
      }
      if (param6) {
        _loc16_ = 0;
        while (_loc16_ < _loc12_) {
          _loc14_ = (_loc16_ + 1) / (_loc12_ + 1);
          param1.items![_loc16_ + _loc13_].details!.x = _loc14_;
          _loc16_++;
        }
      }
    }
    return _loc8_;
  }
}
