// com.miniclip.scrapattack.rendering.spritecontrollers.TazerRayTiling
//
// The ray's lightning: up to three tiles of the level's `assets.TaserRayLevel<n>` clip in a row, as many as the ray
// is long. A tile taken off is stopped. Tiles 1 and 2 do not play while off the display list (docs/deviations.md
// DV3); in Flash they run on, so a tile put back may show another frame than it would there.
import { asClass, uint } from '../../../../../../flash/as3';
import type { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { getDefinitionByName } from '../../../../../../flash/utils/getDefinitionByName';

export class TazerRayTiling extends Sprite {
  private _tiles: MovieClip[];

  constructor(param1: number) {
    super();
    param1 = uint(param1);
    this._tiles = [];
    const _loc2_ = asClass<MovieClip>(getDefinitionByName('assets.TaserRayLevel' + param1))!;
    this._tiles[0] = new _loc2_();
    this._tiles[1] = new _loc2_();
    this._tiles[2] = new _loc2_();
    this._tiles[1].x = this._tiles[0].width;
    this._tiles[2].x = this._tiles[0].width * 2;
    this._tiles[0].y = -(this._tiles[0].height / 2);
    this._tiles[1].y = -(this._tiles[1].height / 2);
    this._tiles[2].y = -(this._tiles[2].height / 2);
    this.addChild(this._tiles[0]);
  }

  setWidth(param1: number): void {
    if (param1 > this._tiles[0].width * this.scaleX) {
      this.addChild(this._tiles[1]);
      if (param1 > (this._tiles[1].x + this._tiles[1].width) * this.scaleX) {
        this.addChild(this._tiles[2]);
      } else if (this.contains(this._tiles[2])) {
        this._tiles[2].stop();
        this.removeChild(this._tiles[2]);
      }
    } else {
      if (this.contains(this._tiles[1])) {
        this._tiles[1].stop();
        this.removeChild(this._tiles[1]);
      }
      if (this.contains(this._tiles[2])) {
        this._tiles[2].stop();
        this.removeChild(this._tiles[2]);
      }
    }
  }
}
