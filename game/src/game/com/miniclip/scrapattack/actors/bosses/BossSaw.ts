// com.miniclip.scrapattack.actors.bosses.BossSaw
//
// testCollision ends with two nested tests that do nothing, as in the original. `_sawContactInfo` is set from
// outside (BossActor.onCollision) and read by nobody in the game.
import type Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import type { World } from '../../../box2dgame/World';
import { RoboMe } from '../robome/RoboMe';

type b2Fixture = Box2D.Dynamics.b2Fixture;

export class BossSaw {
  private _fixture: b2Fixture;

  private _sawContact = false;

  private _sawContactInfo: ContactNotification | null = null;

  private _world: World;

  private _damage: number;

  constructor(param1: b2Fixture, param2 = 10) {
    this._damage = param2;
    this._fixture = param1;
    // Actor is an interface without a runtime value; body user data is always an actor.
    this._world = (this._fixture.GetBody().GetUserData() as Actor).world;
  }

  step(_param1: number): void {
    if (this.turnedOn) {
      this.testCollision();
    }
  }

  private testCollision(): void {
    let _loc3_: Actor | null;
    let _loc1_ = false;
    let _loc2_ = this._fixture.GetBody().GetContactList();
    while (_loc2_) {
      if (_loc2_.contact.GetFixtureA() == this._fixture || _loc2_.contact.GetFixtureB() == this._fixture) {
        // Actor is an interface without a runtime value; body user data is always an actor or null.
        _loc3_ = (_loc2_.other.GetUserData() as Actor | null) ?? null;
        if (_loc3_ instanceof RoboMe) {
          _loc1_ = true;
          _loc3_.takeDamage(this._damage);
        }
      }
      _loc2_ = _loc2_.next;
    }
    if (!(!this._sawContact && _loc1_)) {
      if (this._sawContact && !_loc1_) {
        // empty in the original
      }
    }
    this._sawContact = _loc1_;
    if (!_loc1_) {
      this._sawContactInfo = null;
    }
  }

  get turnedOn(): boolean {
    return true;
  }

  get fixture(): b2Fixture {
    return this._fixture;
  }

  getContactInfo(): ContactNotification | null {
    return this._sawContactInfo;
  }

  setContactInfo(param1: ContactNotification | null): void {
    this._sawContactInfo = param1;
  }
}
