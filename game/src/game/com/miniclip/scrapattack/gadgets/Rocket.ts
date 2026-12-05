// com.miniclip.scrapattack.gadgets.Rocket
//
// `_exploded` is never set to true anywhere in the original, so onExplode runs every time it is called; kept.
import type { Point } from '../../../../../flash/geom/Point';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import type { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';
import { CageActor } from '../actors/CageActor';
import { Explosion } from '../actors/Explosion';

export class Rocket extends Projectile {
  private _explosion: Explosion;

  protected _exploded = false;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    param8: Explosion | null = null,
  ) {
    super(param1, param2, param3, param4, param5, param6, param7, 0.3);
    this.damagePoints = 0;
    if (!param8) {
      param8 = new Explosion(this._world, param2, 1.5, 25, null);
    }
    this._explosion = param8;
  }

  protected override onCollision(param1: ContactNotification): void {
    if (!(param1.actorB instanceof Explosion) && !(param1.actorB instanceof CageActor)) {
      this.onExplode();
    }
    super.onCollision(param1);
  }

  protected override onExplode(): void {
    if (this._exploded) {
      return;
    }
    this._explosion.setPosition(this.position.clone());
    this._explosion.velocity = this.linearVelocity.clone();
    super.onExplode();
    this._world.addActor(this._explosion);
  }

  override clone(): Projectile {
    const _loc1_ = new Rocket(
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
