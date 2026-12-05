// com.miniclip.scrapattack.gadgets.Granade (the original's spelling)
import type { Point } from '../../../../../flash/geom/Point';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import type { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';
import { Explosion } from '../actors/Explosion';

export class Granade extends Projectile {
  private _explosion: Explosion;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4: Material | null = null,
    param5: Box2D.Dynamics.b2FilterData | null = null,
    param6: Explosion | null = null,
  ) {
    super(param1, param2, param3, false, true, param4, param5, 0.3);
    this.lifeSpan = 3;
    this.damagePoints = 0;
    if (!param6) {
      param6 = new Explosion(this._world, param2, 3, 600, null);
    }
    this._explosion = param6;
  }

  protected override onCollision(param1: ContactNotification): void {
    if (!(param1.actorB instanceof Explosion)) {
      this.onTerminate();
    }
  }

  protected override onTerminate(): void {
    this.onExplode();
    super.onTerminate();
  }

  protected override onExplode(): void {
    this._explosion.setPosition(this.position.clone());
    this._world.addActor(this._explosion);
  }
}
