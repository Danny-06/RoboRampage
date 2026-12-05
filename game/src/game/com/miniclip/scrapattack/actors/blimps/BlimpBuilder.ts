// com.miniclip.scrapattack.actors.blimps.BlimpBuilder
//
// getShieldFromBody walks to the end of the fixture list and returns the loop variable, which is null by then,
// so a blimp never has a shield fixture and Blimp.setShield always returns early. Kept as in the original.
// getDebris reuses one fixture definition for both pieces and changes its shape between the two calls, as the
// original does (each Debris builds its body in its constructor). RobotFactory is imported for its type only: it
// imports this class.
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Projectile } from '../../../box2dgame/actors/Projectile';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { GlobalSettings } from '../../GlobalSettings';
import { Bullet } from '../../gadgets/Bullet';
import { Gun } from '../../gadgets/Gun';
import { CategoryBits } from '../../utils/CategoryBits';
import { Materials } from '../../utils/Materials';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import type { Blimp } from './Blimp';

const { b2PolygonShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;
const { b2Body, b2BodyDef, b2FilterData, b2FixtureDef } = Box2D.Dynamics;

export class BlimpBuilder extends ActorBuilder {
  private _factory: RobotFactory | null;

  private _bulletPrototype: Projectile | null = null;

  constructor(param1: World, param2: RobotFactory) {
    super(param1, 1);
    this._factory = param2;
  }

  override destroy(): void {
    this._factory = null;
    super.destroy();
  }

  getBody(param1: Box2D.Dynamics.b2FilterData): Box2D.Dynamics.b2Body {
    let _loc8_: Box2D.Dynamics.b2FixtureDef | null = null;
    const _loc2_ = new b2BodyDef();
    _loc2_.type = b2Body.b2_dynamicBody;
    _loc2_.angularDamping = 10;
    const _loc3_ = this._world!.world!.CreateBody(_loc2_);
    const _loc4_: Box2D.Dynamics.b2FixtureDef[] = [];
    _loc4_.push(this.getBodyFixtureDef());
    _loc4_.push(this.getShieldFixtureDef());
    const _loc5_ = _loc4_.length;
    let _loc7_ = 0;
    while (_loc7_ < _loc5_) {
      _loc8_ = _loc4_[_loc7_];
      _loc8_.filter.categoryBits = param1.categoryBits;
      _loc8_.filter.maskBits = param1.maskBits;
      _loc3_.CreateFixture(_loc8_);
      _loc7_++;
    }
    return _loc3_;
  }

  getShieldFromBody(param1: Box2D.Dynamics.b2Body): Box2D.Dynamics.b2Fixture | null {
    let _loc2_: Box2D.Dynamics.b2Fixture | null = null;
    let _loc3_: Box2D.Dynamics.b2Fixture | null = param1.GetFixtureList();
    while (_loc3_) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the last fixture, never returned (see above)
      _loc2_ = _loc3_;
      _loc3_ = _loc3_.GetNext();
    }
    return _loc3_;
  }

  getWeapon(param1: Blimp): Gun {
    const _loc2_ = new Gun(param1);
    _loc2_.automaticRepetition = true;
    _loc2_.reloadTime = GlobalSettings.blimpWeaponReloadtime + 20 - param1.blimpConfig.aggressiveness * 4;
    _loc2_.reloadTime *= 2;
    _loc2_.ammunitionSpeed = GlobalSettings.blimpWeaponAmmoSpeed;
    _loc2_.position.x = -0.1;
    _loc2_.position.y = 1.1;
    _loc2_.length = 1.7;
    _loc2_.errorRate = 2;
    _loc2_.projectilePrototype = this.getBulletPrototype(param1.world);
    return _loc2_;
  }

  getDebris(param1: Blimp, param2: number): Actor[] {
    const _loc3_: Actor[] = [];
    const _loc4_: Box2D.Dynamics.b2FixtureDef[] = [];
    const _loc5_ = new b2FixtureDef();
    _loc4_.push(_loc5_);
    _loc5_.friction = Materials.BLIMP.friction;
    _loc5_.restitution = Materials.BLIMP.restitution;
    _loc5_.density = Materials.BLIMP.density;
    const _loc6_ = new b2PolygonShape();
    let _loc7_: Box2D.Common.Math.b2Vec2[] = [];
    _loc7_.push(new b2Vec2(0.6266666666666667, 0.5933333333333334));
    _loc7_.push(new b2Vec2(-0.32833333333333337, 0.8716666666666667));
    _loc7_.push(new b2Vec2(-1.1833333333333333, 0.33));
    _loc7_.push(new b2Vec2(-1.0816666666666668, -0.2816666666666667));
    _loc7_.push(new b2Vec2(-0.27166666666666667, -0.7116666666666667));
    _loc7_.push(new b2Vec2(0.7366666666666667, -0.21333333333333335));
    _loc6_.SetAsArray(_loc7_);
    _loc5_.shape = _loc6_;
    _loc3_.push(
      this._factory!.createDebris(
        'DeadBlimpA',
        this._world!,
        param1.terrain!,
        _loc4_,
        param1.position.clone(),
        param1.linearVelocity.add(new Point(-0.5, -0.5)),
        param2,
      ),
    );
    _loc7_ = [];
    _loc7_.push(new b2Vec2(1.1683333333333334, -0.2866666666666667));
    _loc7_.push(new b2Vec2(1.2366666666666668, 0.09166666666666666));
    _loc7_.push(new b2Vec2(1.0633333333333335, 0.34500000000000003));
    _loc7_.push(new b2Vec2(0.7416666666666667, 0.5850000000000001));
    _loc7_.push(new b2Vec2(-0.15833333333333333, -0.7050000000000001));
    _loc7_.push(new b2Vec2(0.8566666666666668, -0.5216666666666667));
    const _loc8_ = new b2PolygonShape();
    _loc8_.SetAsArray(_loc7_);
    _loc5_.shape = _loc8_;
    _loc3_.push(
      this._factory!.createDebris(
        'DeadBlimpB',
        this._world!,
        param1.terrain!,
        _loc4_,
        param1.position.clone(),
        param1.linearVelocity.add(new Point(0.5, -0.5)),
        param2,
      ),
    );
    return _loc3_;
  }

  private getBodyFixtureDef(): Box2D.Dynamics.b2FixtureDef {
    const _loc1_: Point[] = [];
    _loc1_.push(new Point(1.1166666666666667, -0.48333333333333334));
    _loc1_.push(new Point(1.3166666666666667, 0.016666666666666666));
    _loc1_.push(new Point(1.05, 0.38333333333333336));
    _loc1_.push(new Point(-0.8833333333333333, 0.38333333333333336));
    _loc1_.push(new Point(-1.15, 0.016666666666666666));
    _loc1_.push(new Point(-0.95, -0.48333333333333334));
    _loc1_.push(new Point(-0.48333333333333334, -0.7166666666666667));
    _loc1_.push(new Point(0.08333333333333333, -0.7833333333333333));
    _loc1_.push(new Point(0.65, -0.7166666666666667));
    return new PolygonDefinition(_loc1_, Materials.BLIMP);
  }

  private getShieldFixtureDef(): Box2D.Dynamics.b2FixtureDef {
    const _loc1_: Point[] = [];
    _loc1_.push(new Point(0.08333333333333333, 0.7833333333333333));
    _loc1_.push(new Point(-0.55, 0.6833333333333333));
    _loc1_.push(new Point(-0.8833333333333333, 0.38333333333333336));
    _loc1_.push(new Point(1.05, 0.38333333333333336));
    _loc1_.push(new Point(0.7166666666666667, 0.6833333333333333));
    return new PolygonDefinition(_loc1_, Materials.BLIMP);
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
}
