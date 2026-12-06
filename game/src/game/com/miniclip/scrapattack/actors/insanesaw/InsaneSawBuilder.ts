// com.miniclip.scrapattack.actors.insanesaw.InsaneSawBuilder
import { int } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import { RegularPolygonDefinition } from '../../../box2dgame/types/RegularPolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { CategoryBits } from '../../utils/CategoryBits';
import { Materials } from '../../utils/Materials';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import type { InsaneSaw } from './InsaneSaw';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;
const { b2FixtureDef } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;
type b2Fixture = Box2D.Dynamics.b2Fixture;
type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;

export class InsaneSawBuilder extends ActorBuilder {
  private _factory: RobotFactory | null;

  constructor(param1: World | null, param2: RobotFactory) {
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
    return this._factory!.partFactory!.createTrunk(this._world!.world!, _loc3_);
  }

  getWheel(param1: Box2D.Dynamics.b2FilterData): b2Body {
    return this._factory!.partFactory!.createWheel(this._world!.world!, 1, 6, param1, false);
  }

  getMotor(param1: b2Body, param2: b2Body): Box2D.Dynamics.Joints.b2RevoluteJoint | null {
    return this._factory!.partFactory!.createMotor(
      this._world!.world!,
      param1,
      param2,
      new Point(0, -0.5),
      new Point(0, -0.5),
    );
  }

  buildSaw(param1: b2Body): b2Fixture {
    const _loc2_ = new b2FixtureDef();
    _loc2_.density = Materials.INSANESAW_BLADE.density;
    _loc2_.restitution = Materials.INSANESAW_BLADE.restitution;
    _loc2_.friction = Materials.INSANESAW_BLADE.friction;
    _loc2_.filter.categoryBits = CategoryBits.ENEMY;
    _loc2_.filter.maskBits =
      CategoryBits.ALL - CategoryBits.TERRAIN - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    _loc2_.shape = new b2CircleShape(0.5);
    const _loc3_ = param1.CreateFixture(_loc2_);
    this.positionSawBlade(_loc3_, 1);
    return _loc3_;
  }

  positionSawBlade(param1: b2Fixture, param2: number): void {
    param2 = int(param2);
    const _loc3_ = param1.GetShape();
    if (_loc3_ instanceof b2CircleShape) {
      _loc3_.SetLocalPosition(new b2Vec2(param2 * 1.1, -1.7));
    }
  }

  getDebris(param1: InsaneSaw): Actor[] {
    let _loc4_: b2FixtureDef[];
    const _loc2_: Actor[] = [];
    const _loc3_ = -param1.motorSpeed;
    const factory = this._factory!;
    const world = this._world!;
    const terrain = param1.terrain!;
    _loc4_ = [];
    _loc4_.push(new RegularPolygonDefinition(new Point(0, 0), 0.5, 8, Materials.INSANESAW_HEAD));
    _loc2_.push(
      factory.createDebris(
        'WheelDebris',
        world,
        terrain,
        _loc4_,
        new Point(param1.position.x - 0.5, param1.position.y - 0.5),
        new Point(-_loc3_, -3),
        _loc3_,
      ),
    );
    _loc4_ = [];
    const _loc5_: Point[] = [];
    _loc5_.push(new Point(0.21666666666666667, -0.35));
    _loc5_.push(new Point(-0.15, -0.35));
    _loc5_.push(new Point(-0.5166666666666667, -2.0166666666666666));
    _loc5_.push(new Point(0.05, -2.15));
    _loc5_.push(new Point(0.45, -1.4833333333333334));
    const _loc6_: b2FixtureDef = new PolygonDefinition(_loc5_, Materials.INSANESAW_HEAD);
    _loc4_.push(_loc6_);
    _loc2_.push(
      factory.createDebris(
        'InsaneSawDebris',
        world,
        terrain,
        _loc4_,
        new Point(param1.position.x, param1.position.y - 0.1),
        new Point(_loc3_ * 0.25, -3),
        _loc3_,
      ),
    );
    _loc4_ = [];
    _loc4_.push(new RegularPolygonDefinition(new Point(0, 0), 0.5, 8, Materials.INSANESAW_HEAD));
    _loc2_.push(
      factory.createDebris(
        'WheelDebris',
        world,
        terrain,
        _loc4_,
        new Point(param1.position.x + 0.5, param1.position.y - 0.5),
        new Point(_loc3_, -3),
        _loc3_,
      ),
    );
    const _loc7_: b2FixtureDef[] = [];
    _loc7_.push(new RegularPolygonDefinition(new Point(0, 0), 0.55, 5, Materials.INSANESAW_BLADE));
    _loc2_.push(
      factory.createDebris(
        'SawDebris',
        world,
        terrain,
        _loc7_,
        new Point(param1.position.x, param1.position.y - 3),
        new Point(-_loc3_, -2),
        -_loc3_ * 3,
        0,
      ),
    );
    return _loc2_;
  }

  private getHeadFixture(): b2FixtureDef {
    const _loc1_: Point[] = [];
    _loc1_.push(new Point(13 / 30, -32 / 30));
    _loc1_.push(new Point(-13 / 30, -32 / 30));
    _loc1_.push(new Point(-10 / 30, -58 / 30));
    _loc1_.push(new Point(10 / 30, -58 / 30));
    return new PolygonDefinition(_loc1_, Materials.INSANESAW_HEAD);
  }
}
