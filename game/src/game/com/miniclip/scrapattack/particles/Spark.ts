// com.miniclip.scrapattack.particles.Spark
import { int } from '../../../../../flash/as3';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import type { ParticleModel } from './core/ParticleModel';
import { SpriteParticle } from './core/SpriteParticle';

export class Spark extends SpriteParticle {
  private colours: number[] = [16777215, 16777215, 16777215, 16763904];

  override update(param1: ParticleModel): void {
    this.graphics.clear();
    const _loc2_ = (param1.startLife - param1.life) / param1.startLife;
    let _loc3_ = _loc2_ * (this.colours.length - 1);
    const _loc4_ = int(Math.floor(_loc3_));
    // An index past the end reads undefined, which int() makes 0, as in ActionScript.
    const _loc5_ = int(this.colours[_loc4_]);
    const _loc6_ = int(this.colours[_loc4_ + 1]);
    const _loc7_ = (_loc5_ >> 16) & 0xff;
    const _loc8_ = (_loc5_ >> 8) & 0xff;
    const _loc9_ = _loc5_ & 0xff;
    const _loc10_ = (_loc6_ >> 16) & 0xff;
    const _loc11_ = (_loc6_ >> 8) & 0xff;
    const _loc12_ = _loc6_ & 0xff;
    _loc3_ -= _loc4_;
    const _loc13_ = int(_loc7_ + (_loc10_ - _loc7_) * _loc3_);
    const _loc14_ = int(_loc8_ + (_loc11_ - _loc8_) * _loc3_);
    const _loc15_ = int(_loc9_ + (_loc12_ - _loc9_) * _loc3_);
    const _loc16_ = (_loc13_ << 16) | (_loc14_ << 8) | _loc15_;
    this.graphics.lineStyle(2, _loc16_);
    this.graphics.moveTo(0, 0);
    this.graphics.lineTo(0 - param1.velocity.x * 2, 0 - param1.velocity.y * 2);
    this.x = param1.position.x;
    this.y = param1.position.y;
    this.alpha = param1.alpha;
  }

  override getDisplayObject(): DisplayObject {
    return this;
  }
}
