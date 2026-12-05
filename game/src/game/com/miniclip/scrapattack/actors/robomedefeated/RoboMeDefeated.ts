// com.miniclip.scrapattack.actors.robomedefeated.RoboMeDefeated
//
// createBodies runs during BaseActor's constructor and reads _position: the fields are set in preSuper (trap 20).
import { preSuper } from '../../../../../../flash/as3';
import type { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { BaseActor } from '../../../box2dgame/actors/BaseActor';
import { BodyTypes } from '../../../box2dgame/types/BodyTypes';
import type { World } from '../../../box2dgame/World';
import { CategoryBits } from '../../utils/CategoryBits';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;
const { b2BodyDef, b2FilterData, b2FixtureDef } = Box2D.Dynamics;

export class RoboMeDefeated extends BaseActor {
  private _elapsed!: number;

  private _position!: Point;

  private _lifeTime!: number;

  constructor(param1: World, param2: Point) {
    preSuper(new.target, (self) => {
      self._elapsed = 0;
      self._lifeTime = 16;
      self._position = param2;
    });
    const _loc3_ = new b2FilterData();
    _loc3_.categoryBits = CategoryBits.HERO;
    super(param1, _loc3_);
    this.symbolID = 'RoboMeDefeated';
    this._health = -1;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = new b2BodyDef();
    _loc2_.position.Set(this._position.x, this._position.y);
    _loc2_.type = BodyTypes.DYNAMIC;
    _loc2_.fixedRotation = true;
    const _loc3_ = new b2FixtureDef();
    _loc3_.density = 5;
    _loc3_.friction = 0.5;
    _loc3_.restitution = 0.1;
    const _loc4_ = new b2CircleShape(1);
    _loc4_.SetLocalPosition(new b2Vec2(0, -1));
    _loc3_.shape = _loc4_;
    _loc3_.filter = param1;
    const _loc5_ = this._world.world!.CreateBody(_loc2_);
    _loc5_.CreateFixture(_loc3_);
    this.addBody(_loc5_);
  }

  override step(param1: number): void {
    super.step(param1);
    if (this._elapsed >= this._lifeTime) {
      this._world.removeActor(this);
    }
    this._elapsed += param1;
  }

  protected override onAddedToWorld(): void {}
}
