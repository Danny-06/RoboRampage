// com.miniclip.box2dgame.types.ContactNotification
import { cast } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import { BaseActor } from '../actors/BaseActor';

export class ContactNotification {
  private _actorA: BaseActor | null = null;

  private _bodyA: Box2D.Dynamics.b2Body;

  private _fixtureA: Box2D.Dynamics.b2Fixture;

  private _actorB: BaseActor | null = null;

  private _bodyB: Box2D.Dynamics.b2Body;

  private _fixtureB: Box2D.Dynamics.b2Fixture;

  private _location: Point;

  constructor(param1: Box2D.Dynamics.b2Fixture, param2: Box2D.Dynamics.b2Fixture, param3: Point) {
    this._fixtureA = param1;
    this._fixtureB = param2;
    this._bodyA = param1.GetBody();
    this._bodyB = param2.GetBody();
    this._actorA = cast(this._bodyA.GetUserData(), BaseActor);
    this._actorB = cast(this._bodyB.GetUserData(), BaseActor);
    this._location = param3;
  }

  // String() of an actor or an AABB prints "[object Object]" where Flash prints "[object BaseActor]": debug text only.
  /* eslint-disable @typescript-eslint/no-base-to-string */
  toString(): string {
    let _loc1_ = '[ContactNotification object]:\n';
    _loc1_ += ' location:' + String(this.location) + '\n';
    _loc1_ += ' actorA  :' + String(this._actorA) + '\n';
    _loc1_ += ' actorB  :' + String(this._actorB) + '\n';
    _loc1_ += ' fixtureA:' + String(this._fixtureA.GetAABB()) + '\n';
    return _loc1_ + (' fixtureB:' + String(this._fixtureB.GetAABB()) + '\n');
  }
  /* eslint-enable @typescript-eslint/no-base-to-string */

  get location(): Point {
    return this._location;
  }

  get actorA(): BaseActor | null {
    return this._actorA;
  }

  get actorB(): BaseActor | null {
    return this._actorB;
  }

  get bodyA(): Box2D.Dynamics.b2Body {
    return this._bodyA;
  }

  get bodyB(): Box2D.Dynamics.b2Body {
    return this._bodyB;
  }

  get fixtureA(): Box2D.Dynamics.b2Fixture {
    return this._fixtureA;
  }

  get fixtureB(): Box2D.Dynamics.b2Fixture {
    return this._fixtureB;
  }
}
