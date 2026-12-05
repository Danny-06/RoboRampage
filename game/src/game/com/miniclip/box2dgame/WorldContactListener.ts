// com.miniclip.box2dgame.WorldContactListener
import { uint } from '../../../../flash/as3';
import { Point } from '../../../../flash/geom/Point';
import Box2D from '../../../../vendor/box2dweb/box2d.js';
import { ContactNotification } from './types/ContactNotification';

const { b2WorldManifold } = Box2D.Collision;

export class WorldContactListener extends Box2D.Dynamics.b2ContactListener {
  private _queue: ContactNotification[];

  constructor() {
    super();
    this._queue = [];
  }

  step(): void {
    this.processQueue();
  }

  override BeginContact(param1: Box2D.Dynamics.Contacts.b2Contact): void {
    const _loc2_ = this.getContactNotification(param1);
    const _loc3_ = _loc2_;
    const _loc4_ = new ContactNotification(_loc3_.fixtureB, _loc3_.fixtureA, _loc3_.location);
    if (Boolean(_loc3_.actorA) && Boolean(_loc3_.actorB)) {
      this._queue.push(_loc3_);
      this._queue.push(_loc4_);
    }
  }

  private processQueue(): void {
    let _loc3_: ContactNotification;
    const _loc1_ = uint(this._queue.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._queue.shift()!;
      _loc3_.actorA!.boxgame_notifyCollision(_loc3_);
      _loc2_++;
    }
  }

  private getContactNotification(param1: Box2D.Dynamics.Contacts.b2Contact): ContactNotification {
    const _loc2_ = new Point();
    const _loc3_ = new b2WorldManifold();
    param1.GetWorldManifold(_loc3_);
    _loc2_.x = _loc3_.m_points[0].x;
    _loc2_.y = _loc3_.m_points[0].y;
    return new ContactNotification(param1.GetFixtureA(), param1.GetFixtureB(), _loc2_);
  }
}
