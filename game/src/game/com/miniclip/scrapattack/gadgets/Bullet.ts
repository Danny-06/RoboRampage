// com.miniclip.scrapattack.gadgets.Bullet
import type { Point } from '../../../../../flash/geom/Point';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';

export class Bullet extends Projectile {
  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    param8 = 0.1,
  ) {
    super(param1, param2, param3, param4, param5, param6, param7, param8);
    this.damagePoints = 0;
  }

  override clone(): Projectile {
    const _loc1_: Projectile = new Bullet(
      this._world,
      this.position,
      this.linearVelocity,
      this.compensateGravity,
      this.ricochet,
      this._material,
      this._filterData,
    );
    _loc1_.damagePoints = this.damagePoints;
    _loc1_.symbolID = this.symbolID;
    return _loc1_;
  }
}
