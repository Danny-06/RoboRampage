// com.miniclip.gameutils.waves.WaveLoader
//
// LevelLoader's constructor calls nothing that WaveLoader overrides, so the field initialisers stay on the fields
// (docs/port-conventions.md, "Constructors"). The level file's objects are untyped (`Object`): read through
// WaveDetails-style records.
import { int, uint } from '../../../../../flash/as3';
import type { ApplicationDomain } from '../../../../../flash/system/ApplicationDomain';
import { NumberUtils } from '../../scrapattack/utils/NumberUtils';
import { WaveCreator } from '../../scrapattack/utils/WaveCreator';
import { WaveFlags } from '../../scrapattack/utils/WaveFlags';
import { LevelLoader } from '../LevelLoader';
import { Wave } from './Wave';
import { WaveItem, type WaveDetails } from './WaveItem';

type Obj = Record<string, unknown>;

export class WaveLoader extends LevelLoader {
  private _waves: Wave[] = [];

  private _waveCreator: WaveCreator = new WaveCreator();

  constructor(param1: ApplicationDomain | null = null) {
    super(param1);
  }

  protected override notifyCompleteEvent(): void {
    this.buildWaves();
    super.notifyCompleteEvent();
  }

  private buildWaves(): void {
    let _loc1_ = 0;
    let _loc2_ = 0;
    let _loc3_: Obj | null = null;
    let _loc4_: Wave | null = null;
    if (this._levelData!.waves) {
      _loc1_ = uint(this._levelData!.waves.length);
      _loc2_ = 0;
      while (_loc2_ < _loc1_) {
        _loc3_ = this._levelData!.waves[_loc2_];
        _loc4_ = this.buildWave(_loc3_);
        if (_loc4_) {
          this._waves.push(_loc4_);
        }
        _loc2_++;
      }
    }
  }

  private buildWave(param1: Obj): Wave | null {
    let _loc2_: Wave | null = null;
    let _loc4_ = 0;
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    let _loc7_ = 0;
    let _loc8_: number[] | null = null;
    let _loc9_ = 0;
    let _loc10_ = false;
    let _loc11_: WaveFlags | null = null;
    let _loc12_ = NaN;
    let _loc13_: string | null = null;
    let _loc14_: string | null = null;
    let _loc15_ = 0;
    let _loc16_ = 0;
    let _loc17_: Obj | null = null;
    let _loc18_: WaveItem | null = null;
    let _loc3_ = 0;
    if (param1.type) {
      _loc3_ = int(Number(param1.type));
    }
    switch (_loc3_) {
      case 1:
      case 2:
        _loc4_ = 0;
        if (typeof param1.duration === 'number') {
          _loc4_ = int(int(param1.duration) * 1000);
        }
        _loc5_ = 0;
        if (param1.requiredSize) {
          _loc5_ = Number(param1.requiredSize);
        }
        _loc2_ = new Wave(_loc3_, _loc4_, [], _loc5_);
        if (param1.items) {
          const items = param1.items as Obj[];
          _loc15_ = uint(items.length);
          _loc16_ = 0;
          while (_loc16_ < _loc15_) {
            _loc17_ = items[_loc16_];
            _loc18_ = this.buildWaveItem(_loc17_);
            _loc2_.items!.push(_loc18_);
            _loc16_++;
          }
        }
        break;
      case 3:
        _loc6_ = 1;
        if (param1.difficulty) {
          _loc6_ = Number(param1.difficulty);
        }
        _loc7_ = NumberUtils.bin2uint(param1.enemies as string);
        _loc8_ = this._waveCreator.getEnemyLevelsFromString(param1.enemies as string);
        _loc9_ = NumberUtils.bin2uint(param1.weapons as string);
        _loc10_ = false;
        if (param1.health) {
          _loc10_ = Boolean(param1.health);
        }
        _loc11_ = new WaveFlags(_loc7_, _loc8_, _loc9_, _loc10_);
        _loc2_ = this._waveCreator.createRandomWave(_loc6_, _loc11_);
        if (param1.requiredSize) {
          _loc2_.requiredSize = Number(param1.requiredSize);
        }
        break;
      case 4:
        _loc12_ = 10;
        if (param1.junkCount) {
          _loc12_ = Number(param1.junkCount);
        }
        _loc2_ = this._waveCreator.createJunkWave(_loc12_);
        if (param1.requiredSize) {
          _loc2_.requiredSize = Number(param1.requiredSize);
        }
        break;
      case 5:
        _loc6_ = 1;
        if (param1.difficulty) {
          _loc6_ = Number(param1.difficulty);
        }
        _loc10_ = false;
        if (param1.health) {
          _loc10_ = Boolean(param1.health);
        }
        _loc9_ = NumberUtils.bin2uint(param1.weapons as string);
        _loc13_ = '11111';
        if (param1.bossweapons) {
          _loc13_ = param1.bossweapons as string;
        }
        _loc2_ = this._waveCreator.createBossWave(_loc6_, _loc13_, _loc9_, _loc10_);
        if (param1.requiredSize) {
          _loc2_.requiredSize = Number(param1.requiredSize);
        }
        break;
      case 6:
        _loc14_ = '';
        if (param1.text) {
          _loc14_ = param1.text as string;
        }
        _loc2_ = this._waveCreator.createSuccessWave(_loc14_);
    }
    return _loc2_;
  }

  private buildWaveItem(param1: Obj): WaveItem {
    const _loc2_ = param1.time != null ? uint(uint(Number(param1.time)) * 1000) : 0;
    // eslint-disable-next-line @typescript-eslint/no-base-to-string -- ActionScript String() of a JSON value
    const _loc3_ = param1.type ? String(param1.type) : '';
    const _loc4_ = param1.details ? (param1.details as WaveDetails) : null;
    const _loc5_ = typeof param1.required === 'boolean' ? Boolean(param1.required) : false;
    return new WaveItem(_loc2_, _loc3_, _loc4_, _loc5_);
  }

  get waves(): Wave[] {
    return this._waves;
  }
}
