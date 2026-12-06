// com.miniclip.scrapattack.hud.HealthBar
// `_level` is declared and never used, as in the original.
import { as, int } from '../../../../../flash/as3';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { AntiAliasType } from '../../../../../flash/text/constants';
import { TextField } from '../../../../../flash/text/TextField';
import { GlobalSettings } from '../GlobalSettings';
import { HUD } from './HUD';

export class HealthBar {
  private _asset: MovieClip;

  private _level = -1;

  constructor(param1: MovieClip | null) {
    this._asset = param1!;
    if (this._asset == null) {
      // eslint-disable-next-line @typescript-eslint/no-base-to-string -- the original's message; Flash prints "null" here
      throw new Error('asset was null: ' + String(param1));
    }
    this.setFont();
  }

  private setFont(): void {
    const _loc1_ = this.getMain();
    const _loc2_ = as(_loc1_.getChildByName('txt_top'), TextField)!;
    const _loc3_ = as(_loc1_.getChildByName('txt_bottom'), TextField)!;
    _loc2_.embedFonts = true;
    _loc2_.antiAliasType = AntiAliasType.ADVANCED;
    _loc2_.defaultTextFormat = HUD.createTextFormat(16777215, 14, -2);
    _loc3_.embedFonts = true;
    _loc3_.antiAliasType = AntiAliasType.ADVANCED;
    _loc3_.defaultTextFormat = HUD.createTextFormat(16777215, 14, -2);
    _loc3_.text = _loc2_.text = 'ENERGY';
  }

  update(param1: number): void {
    this.setPercentage(
      as(this._asset.getChildByName('main'), MovieClip)!,
      int(param1),
      GlobalSettings.roboMeDefaultHealth,
    );
  }

  private setPercentage(param1: MovieClip, param2: number, param3: number): void {
    param2 = int(param2);
    param3 = int(param3);
    let _loc5_ = 0;
    let _loc6_ = 0;
    const _loc4_ = param1.currentFrame;
    if (param2 == -1) {
      _loc5_ = 0;
    } else {
      _loc6_ = int(Math.round((param2 / param3) * 100));
      _loc5_ = 100 - _loc6_;
    }
    if (_loc4_ != _loc5_) {
      param1.gotoAndStop(_loc5_);
      this.setFont();
    }
  }

  private getMain(): MovieClip {
    return as(this._asset.getChildByName('main'), MovieClip)!;
  }

  get asset(): MovieClip {
    return this._asset;
  }
}
