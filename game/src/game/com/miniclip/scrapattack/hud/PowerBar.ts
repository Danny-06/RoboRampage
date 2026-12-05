// com.miniclip.scrapattack.hud.PowerBar
import { as, int } from '../../../../../flash/as3';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { AntiAliasType } from '../../../../../flash/text/constants';
import { TextField } from '../../../../../flash/text/TextField';
import type { UpgradeableGun } from '../gadgets/UpgradeableGun';
import { HUD } from './HUD';

export class PowerBar {
  private _asset: MovieClip;

  private _name: string;

  private _gun: UpgradeableGun;

  private _level = -1;

  private txt_original_x = NaN;

  private txt_original_width = NaN;

  constructor(param1: MovieClip | null, param2: string, param3: UpgradeableGun) {
    this._asset = param1!;
    this._name = param2;
    this._gun = param3;
    if (this._asset == null) {
      // eslint-disable-next-line @typescript-eslint/no-base-to-string -- the original's message
      throw new Error('asset was null: ' + String(param1) + ',' + String(param3));
    }
    const _loc4_ = this.getMain();
    const _loc5_ = as(_loc4_.getChildByName('txt_top'), TextField)!;
    const _loc6_ = as(_loc4_.getChildByName('txt_bottom'), TextField)!;
    _loc5_.embedFonts = true;
    _loc5_.antiAliasType = AntiAliasType.ADVANCED;
    _loc5_.defaultTextFormat = HUD.createTextFormat(16777215, 14, -2);
    _loc6_.embedFonts = true;
    _loc6_.antiAliasType = AntiAliasType.ADVANCED;
    _loc6_.defaultTextFormat = HUD.createTextFormat(16777215, 14, -2);
    this._asset.visible = false;
    this.txt_original_x = this.getMain().getChildByName('txt_top')!.x;
    this.txt_original_width = this.getMain().getChildByName('txt_top')!.width;
    this.updateLevel();
  }

  private updateLevel(): void {
    let _loc7_: MovieClip | null = null;
    let _loc8_: MovieClip | null = null;
    let _loc9_: MovieClip | null = null;
    let _loc10_: TextField | null = null;
    this._level = int(this._gun.upgradeLevel);
    this._asset.gotoAndStop(10 * (this._level - 1));
    const _loc1_ = as(this.getMain().getChildByName('mc_infinity'), MovieClip)!;
    const _loc2_ = as(this.getMain().getChildByName('txt_top'), TextField)!;
    const _loc3_ = as(this.getMain().getChildByName('txt_bottom'), TextField)!;
    const _loc4_ = as(this.getMain().getChildByName('mc_bg'), MovieClip)!;
    _loc4_.gotoAndStop(this._level);
    const _loc5_ = _loc1_.width / 2 + 2;
    if (this._level == 1) {
      this.setText(this._name);
      _loc2_.autoSize = 'center';
      _loc1_.x = _loc2_.x + _loc2_.width - 6;
      _loc1_.visible = true;
      _loc2_.autoSize = 'none';
      _loc2_.x = this.txt_original_x - _loc5_;
      _loc2_.width = this.txt_original_width;
    } else if (this._level != 0) {
      this.setText(this._name + '  ' + String(this._level));
      _loc2_.x = this.txt_original_x;
      _loc2_.width = this.txt_original_width;
      _loc3_.x = _loc2_.x;
      _loc3_.width = _loc2_.width;
      _loc1_.visible = false;
    }
    let _loc6_ = 1;
    while (_loc6_ <= 4) {
      _loc7_ = this.getLevelBar(_loc6_);
      if (_loc7_ != null) {
        _loc8_ = as(_loc7_.getChildByName('mc_bg'), MovieClip)!;
        _loc9_ = as(_loc7_.getChildByName('mc_infinity'), MovieClip)!;
        _loc10_ = as(_loc7_.getChildByName('txt_top'), TextField)!;
        _loc8_.gotoAndStop(_loc6_);
        _loc9_.visible = false;
        _loc10_.visible = false;
      }
      _loc6_++;
    }
  }

  update(): void {
    let _loc1_: MovieClip | null = null;
    let _loc2_ = 0;
    if (this._level != this._gun.upgradeLevel) {
      this.updateLevel();
    } else {
      _loc2_ = 1;
      while (_loc2_ <= 4) {
        _loc1_ = this.getLevelBar(_loc2_);
        if (_loc1_ != null) {
          this.setPercentage(_loc1_, this._gun.getAmmo(_loc2_), this._gun.getMaxAmmo(_loc2_));
        }
        _loc2_++;
      }
      _loc1_ = as(this._asset.getChildByName('main'), MovieClip)!;
      this.setPercentage(_loc1_, this._gun.getAmmo(this._level), this._gun.getMaxAmmo(this._level));
    }
  }

  private setPercentage(param1: MovieClip, param2: number, param3: number): void {
    param2 = int(param2);
    param3 = int(param3);
    let _loc4_ = 0;
    let _loc5_ = 0;
    if (param2 == -1) {
      _loc4_ = 0;
    } else {
      _loc5_ = int(Math.round((param2 / param3) * 100));
      _loc4_ = 100 - _loc5_;
    }
    param1.gotoAndStop(_loc4_);
  }

  private getLevelBar(param1: number): MovieClip | null {
    return as(this._asset.getChildByName('level' + String(param1)), MovieClip);
  }

  private getMain(): MovieClip {
    return as(this._asset.getChildByName('main'), MovieClip)!;
  }

  private setText(param1: string): void {
    const _loc2_ = this.getMain();
    const _loc3_ = as(_loc2_.getChildByName('txt_top'), TextField)!;
    const _loc4_ = as(_loc2_.getChildByName('txt_bottom'), TextField)!;
    _loc3_.text = param1;
    _loc4_.text = param1;
  }

  get gun(): UpgradeableGun {
    return this._gun;
  }

  get asset(): MovieClip {
    return this._asset;
  }
}
