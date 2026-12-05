// com.miniclip.scrapattack.actors.crazygun.CrazyGunBuilder
//
// getTrunk and getBase give their fixture definitions the filter object they are passed, not a copy, as the
// original does. The bullet prototype uses the blimp's bullet symbol, as in the original. RobotFactory is imported
// for its type only: it imports this class.
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Projectile } from '../../../box2dgame/actors/Projectile';
import { Material } from '../../../box2dgame/types/Material';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import { RegularPolygonDefinition } from '../../../box2dgame/types/RegularPolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { GlobalSettings } from '../../GlobalSettings';
import { Bullet } from '../../gadgets/Bullet';
import { Gun } from '../../gadgets/Gun';
import { CategoryBits } from '../../utils/CategoryBits';
import { Materials } from '../../utils/Materials';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import type { CrazyGun } from './CrazyGun';

const { b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;
type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;
type b2RevoluteJoint = Box2D.Dynamics.Joints.b2RevoluteJoint;

export class CrazyGunBuilder extends ActorBuilder {
  private _wheelOffset = 0.75;

  private _wheelDiameter = 1;

  private _bulletPrototype: Projectile | null = null;

  private _factory: RobotFactory | null;

  constructor(param1: World, param2: RobotFactory) {
    super(param1, 1);
    this._factory = param2;
  }

  override destroy(): void {
    this._factory = null;
    super.destroy();
  }

  getTrunk(param1: Box2D.Dynamics.b2FilterData): b2Body {
    const _loc2_ = this.getHeadFixture();
    _loc2_.filter = param1;
    const _loc3_: b2FixtureDef[] = [];
    _loc3_.push(_loc2_);
    return this._factory!.partFactory!.createTrunk(this._world!.world!, _loc3_, true);
  }

  getBase(param1: Box2D.Dynamics.b2FilterData): b2Body {
    const _loc2_: b2FixtureDef[] = [];
    const _loc3_ = new PolygonDefinition(
      [
        new Point(0.75, 0.3),
        new Point(0.75, 0.66),
        new Point(-0.75, 0.66),
        new Point(-0.75, 0.3),
        new Point(0, 0),
      ],
      new Material(0, 0, 0.1),
    );
    _loc3_.filter = param1;
    _loc2_.push(_loc3_);
    const _loc4_ = new PolygonDefinition(
      [new Point(0.5, 1.2), new Point(0.5, 2.2), new Point(-0.5, 2.2), new Point(-0.5, 1.2)],
      new Material(0, 0, 20),
    );
    _loc4_.filter.maskBits = 0;
    _loc2_.push(_loc4_);
    const _loc5_ = this._factory!.partFactory!.createTrunk(this._world!.world!, _loc2_, false);
    _loc5_.SetAngularDamping(1);
    return _loc5_;
  }

  getWheel(param1: Box2D.Dynamics.b2FilterData): b2Body {
    return this._factory!.partFactory!.createWheel(
      this._world!.world!,
      this._wheelDiameter,
      0,
      param1,
      false,
      Materials.CRAZY_WHEEL,
    );
  }

  createMotor(param1: b2Body, param2: b2Body, param3: number): b2RevoluteJoint | null {
    return this._factory!.partFactory!.createMotor(
      this._world!.world!,
      param1,
      param2,
      new Point(param3 * this._wheelOffset, 0.66),
      new Point(0, -this._wheelDiameter / 2),
    );
  }

  createWaistJoint(param1: b2Body, param2: b2Body): b2RevoluteJoint | null {
    const _loc3_ = this._factory!.partFactory!.createRevoluteJoint(
      this._world!.world!,
      param1,
      param2,
      new Point(0, 0),
      new Point(0, 0),
    )!;
    _loc3_.SetLimits(-Math.PI / 2.1, Math.PI / 2.1);
    _loc3_.EnableLimit(true);
    _loc3_.SetMaxMotorTorque(20);
    _loc3_.EnableMotor(true);
    return _loc3_;
  }

  getWeapon(param1: CrazyGun): Gun {
    const _loc2_ = new Gun(param1);
    _loc2_.automaticRepetition = true;
    _loc2_.reloadTime =
      GlobalSettings.crazyGunWeaponReloadtime + 20 - param1.crazyGunConfig.aggressiveness * 4;
    _loc2_.reloadTime *= 2;
    _loc2_.ammunitionSpeed = GlobalSettings.crazyGunWeaponAmmoSpeed;
    _loc2_.position.x = 0;
    _loc2_.position.y = -0.6;
    _loc2_.length = 2.2;
    _loc2_.errorRate = 1;
    _loc2_.projectilePrototype = this.getBulletPrototype(param1.world);
    return _loc2_;
  }

  getDebris(param1: CrazyGun): Actor[] {
    let _loc3_: b2FixtureDef[];
    const _loc2_: Actor[] = [];
    const factory = this._factory!;
    const world = this._world!;
    const terrain = param1.terrain!;
    _loc3_ = [];
    _loc3_.push(new RegularPolygonDefinition(new Point(0, 0), 0.5, 8, Materials.INSANESAW_HEAD));
    _loc2_.push(
      factory.createDebris(
        'WheelDebris2',
        world,
        terrain,
        _loc3_,
        new Point(param1.position.x - this._wheelOffset, param1.position.y),
        new Point(0.5, -4),
        1,
      ),
    );
    _loc2_.push(
      factory.createDebris(
        'WheelDebris2',
        world,
        terrain,
        _loc3_,
        new Point(param1.position.x + this._wheelOffset, param1.position.y),
        new Point(-0.5, -3),
        -1,
      ),
    );
    _loc3_ = [];
    let _loc4_: Point[] = [];
    _loc4_.push(new Point(0.5833333333333334, -0.016666666666666666));
    _loc4_.push(new Point(0.95, 0.55));
    _loc4_.push(new Point(0.7833333333333333, 0.75));
    _loc4_.push(new Point(-0.8833333333333333, 0.8166666666666667));
    _loc4_.push(new Point(-0.9166666666666666, 0.5166666666666667));
    _loc4_.push(new Point(-0.55, 0.05));
    _loc4_.push(new Point(0.05, -0.21666666666666667));
    const _loc5_: b2FixtureDef = new PolygonDefinition(_loc4_, Materials.INSANESAW_HEAD);
    _loc3_.push(_loc5_);
    _loc2_.push(
      factory.createDebris(
        'crazygun.DebrisBase',
        world,
        terrain,
        _loc3_,
        param1.position.clone(),
        new Point(0, -3),
        -1,
      ),
    );
    _loc3_ = [];
    _loc4_ = [];
    _loc4_.push(new Point(-0.18333333333333332, 0.6833333333333333));
    _loc4_.push(new Point(-0.016666666666666666, -0.016666666666666666));
    _loc4_.push(new Point(0.38333333333333336, 0.15));
    _loc4_.push(new Point(0.35, 0.45));
    _loc4_.push(new Point(-0.11666666666666667, 0.9166666666666666));
    const _loc6_: b2FixtureDef = new PolygonDefinition(_loc4_, Materials.INSANESAW_HEAD);
    _loc3_.push(_loc6_);
    _loc4_ = [];
    _loc4_.push(new Point(-0.8833333333333333, -0.85));
    _loc4_.push(new Point(-0.45, -1.15));
    _loc4_.push(new Point(-0.11666666666666667, -0.7833333333333333));
    _loc4_.push(new Point(-0.5833333333333334, -0.21666666666666667));
    const _loc7_: b2FixtureDef = new PolygonDefinition(_loc4_, Materials.INSANESAW_HEAD);
    _loc3_.push(_loc7_);
    _loc4_ = [];
    _loc4_.push(new Point(-0.6833333333333333, 0.4166666666666667));
    _loc4_.push(new Point(-0.45, -1.15));
    _loc4_.push(new Point(0.25, -0.38333333333333336));
    _loc4_.push(new Point(-0.18333333333333332, 0.6833333333333333));
    const _loc8_: b2FixtureDef = new PolygonDefinition(_loc4_, Materials.INSANESAW_HEAD);
    _loc3_.push(_loc8_);
    _loc2_.push(
      factory.createDebris(
        'crazygun.DebrisHead',
        world,
        terrain,
        _loc3_,
        param1.position.add(new Point(-0.13, -1)),
        new Point(0, -5),
        -1,
      ),
    );
    _loc3_ = [];
    _loc3_.push(new RegularPolygonDefinition(new Point(0, 0), 0.5, 8, Materials.INSANESAW_HEAD));
    _loc2_.push(
      factory.createDebris(
        'WheelDebris',
        world,
        terrain,
        _loc3_,
        param1.position.add(new Point(-this._wheelOffset, 0)),
        new Point(-1, -4),
        -1,
      ),
    );
    _loc2_.push(
      factory.createDebris(
        'WheelDebris',
        world,
        terrain,
        _loc3_,
        param1.position.add(new Point(this._wheelOffset, 0)),
        new Point(1, -5),
        1,
      ),
    );
    return _loc2_;
  }

  private getBulletPrototype(param1: World): Projectile {
    let _loc3_: Box2D.Dynamics.b2FilterData | null = null;
    let _loc2_ = false;
    if (this._bulletPrototype) {
      _loc2_ = true;
      if (this._bulletPrototype.world != param1) {
        _loc2_ = false;
      }
    }
    if (!_loc2_) {
      _loc3_ = new b2FilterData();
      _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
      _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
      this._bulletPrototype = new Bullet(param1, null, null, true, false, null, _loc3_);
      this._bulletPrototype.symbolID = 'BlimpBullet';
      this._bulletPrototype.damagePoints = GlobalSettings.enemyWeaponDamage;
    }
    return this._bulletPrototype!;
  }

  private getHeadFixture(): b2FixtureDef {
    const _loc1_: Point[] = [];
    // -0 in the bytecode; the decompiler prints it as 0 (PLAN.md Phase 1, decompiler deviation 1).
    _loc1_.push(new Point(0.53, -0));
    _loc1_.push(new Point(-0.53, -0));
    _loc1_.push(new Point(-0.33, -1.7));
    _loc1_.push(new Point(0.33, -1.7));
    return new PolygonDefinition(_loc1_, Materials.CRAZYGUN_HEAD);
  }
}
