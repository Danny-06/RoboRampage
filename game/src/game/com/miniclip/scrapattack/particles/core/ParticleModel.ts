// com.miniclip.scrapattack.particles.core.ParticleModel
import { Point } from '../../../../../../flash/geom/Point';

export class ParticleModel {
  position: Point = new Point();

  velocity: Point = new Point();

  gravity: Point = new Point();

  damping: Point = new Point(1, 1);

  alpha = 1;

  deltaAlpha = 0;

  scale = 1;

  deltaScale = 0;

  rotation = 0;

  deltaRotation = 0;

  startLife = 80;

  life: number = this.startLife;

  clone(): ParticleModel {
    const _loc1_ = new ParticleModel();
    _loc1_.position = this.position.clone();
    _loc1_.velocity = this.velocity.clone();
    _loc1_.gravity = this.gravity.clone();
    _loc1_.damping = this.damping.clone();
    _loc1_.alpha = this.alpha;
    _loc1_.deltaAlpha = this.deltaAlpha;
    _loc1_.scale = this.scale;
    _loc1_.deltaScale = this.deltaScale;
    _loc1_.rotation = this.rotation;
    _loc1_.deltaRotation = this.deltaRotation;
    _loc1_.startLife = this.startLife;
    _loc1_.life = this.life;
    return _loc1_;
  }
}
