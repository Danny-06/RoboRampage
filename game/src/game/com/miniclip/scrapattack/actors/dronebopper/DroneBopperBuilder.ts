// com.miniclip.scrapattack.actors.dronebopper.DroneBopperBuilder
//
// The original sets `_factory` before super(...). ActorBuilder's constructor calls nothing overridden, so setting it
// after super() gives the same result. (preSuper would not work here: ActorBuilder's family has no root that runs
// pre-super code, so it would never run, trap 20.) getDebris passes the same fixture list to both pieces, the second with both
// polygons in it, as the original does. RobotFactory is imported for its type only: it imports this class.
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { Materials } from '../../utils/Materials';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import type { DroneBopperActor } from './DroneBopperActor';

const { b2Body, b2BodyDef } = Box2D.Dynamics;

type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;

export class DroneBopperBuilder extends ActorBuilder {
  private _factory: RobotFactory | null;

  constructor(param1: World, param2: RobotFactory) {
    super(param1, 1);
    this._factory = param2;
  }

  override destroy(): void {
    this._factory = null;
    super.destroy();
  }

  getBody(param1: Box2D.Dynamics.b2FilterData): Box2D.Dynamics.b2Body {
    let _loc8_: b2FixtureDef | null = null;
    const _loc2_ = new b2BodyDef();
    _loc2_.type = b2Body.b2_dynamicBody;
    _loc2_.angularDamping = 10;
    const _loc3_ = this._world!.world!.CreateBody(_loc2_);
    const _loc4_: b2FixtureDef[] = [];
    _loc4_.push(this.getBodyFixtureDef());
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

  getDebris(param1: DroneBopperActor): Actor[] {
    let _loc3_ = NaN;
    const _loc2_: Actor[] = [];
    const _loc4_: b2FixtureDef[] = [];
    let _loc5_: Point[] = [];
    _loc5_.push(new Point(-4 / 30, -13 / 30));
    _loc5_.push(new Point(25 / 30, -3 / 30));
    _loc5_.push(new Point(-12 / 30, 27 / 30));
    _loc4_.push(new PolygonDefinition(_loc5_, Materials.BLIMP));
    _loc3_ = 1;
    _loc2_.push(
      this._factory!.createDebris(
        'DroneBopperDebris',
        this._world!,
        param1.terrain!,
        _loc4_,
        param1.position.clone(),
        param1.linearVelocity.add(new Point(-0.5, -0.5)),
        _loc3_,
      ),
    );
    _loc5_ = [];
    _loc5_.push(new Point(-25 / 30, -7 / 30));
    _loc5_.push(new Point(13 / 30, -22 / 30));
    _loc5_.push(new Point(23 / 30, 0 / 30));
    _loc5_.push(new Point(-5 / 30, 18 / 30));
    _loc4_.push(new PolygonDefinition(_loc5_, Materials.BLIMP));
    _loc3_ = -1;
    _loc2_.push(
      this._factory!.createDebris(
        'DroneBopperPropellerDebris',
        this._world!,
        param1.terrain!,
        _loc4_,
        param1.position.clone(),
        param1.linearVelocity.add(new Point(0.5, -0.5)),
        _loc3_,
      ),
    );
    return _loc2_;
  }

  private getBodyFixtureDef(): b2FixtureDef {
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
}
