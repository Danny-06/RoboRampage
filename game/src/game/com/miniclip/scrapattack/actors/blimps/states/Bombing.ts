// com.miniclip.scrapattack.actors.blimps.states.Bombing
//
// resolveAttackSingle is never called, as in the original.
import { int } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import Box2D from '../../../../../../../vendor/box2dweb/box2d.js';
import { Fly } from '../../../../box2dgame/actions/Fly';
import type { Projectile } from '../../../../box2dgame/actors/Projectile';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Shield } from '../../../actions/Shield';
import { Granade } from '../../../gadgets/Granade';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import { CategoryBits } from '../../../utils/CategoryBits';
import { Materials } from '../../../utils/Materials';
import type { EnemyRobot } from '../../EnemyRobot';
import { Explosion } from '../../Explosion';
import { BlimpState } from './BlimpState';

const { b2FilterData } = Box2D.Dynamics;

export class Bombing extends BlimpState {
  private _ammo = 0;

  constructor(param1: EnemyRobot) {
    super(param1, 'bombing');
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this._ammo = int(2 * int(this._owner.blimpConfig.aggressiveness));
    const _loc2_ = this._owner.position.x + this._owner.orientation * 20;
    let _loc3_ = this._owner.target!.position.y - 3;
    const terrain = this._owner.terrain!;
    _loc3_ = Math.min(_loc3_, terrain.surface.highestElevation + terrain.position.y - 5);
    this._owner.performAction(new Fly(new Point(_loc2_, _loc3_), 1));
    this._owner.performAction(new Shield(false));
    this._character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_DIVING);
  }

  override update(param1: number): void {
    super.update(param1);
    const _loc2_ = this._owner.navigator.targetLocation!;
    if (_loc2_.subtract(this._owner.position).length < 1) {
      this._fsm!.changeState(this.fsm.travellingState);
    }
    if (this._ammo > 0) {
      this.resolveAttackMultiple();
    } else {
      this._fsm!.changeState(this.fsm.postBombingState);
    }
  }

  private resolveAttackSingle(): void {
    let _loc1_ = NaN;
    let _loc2_ = NaN;
    let _loc3_ = NaN;
    if (Boolean(this._ammo) && Math.abs(this._owner.linearVelocity.x) > 3) {
      _loc1_ = this._owner.target!.position.x - this._owner.position.x;
      _loc2_ = _loc1_ / this._owner.orientation;
      if (_loc2_ > 0) {
        _loc3_ = this._owner.target!.position.y - this._owner.position.y;
        if (Math.abs(_loc1_) < Math.abs(this._owner.linearVelocity.x * _loc3_ * 0.15)) {
          this.dropBomb(this._owner.linearVelocity.clone());
        }
      }
    }
  }

  private resolveAttackMultiple(): void {
    if ((this.elapsed + 40) % 50 == 0) {
      this.dropBomb(this._owner.linearVelocity.clone());
    }
  }

  private dropBomb(param1: Point): void {
    --this._ammo;
    const _loc2_ = new b2FilterData();
    _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
    _loc2_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    const _loc3_ = new Explosion(this._owner.world, this._owner.position, 3, 600, this._owner);
    const _loc4_: Projectile = new Granade(this._owner.world, null, null, Materials.GRANADE, _loc2_, _loc3_);
    _loc4_.symbolID = 'crazygun.Granade';
    _loc4_.setPosition(this._owner.position.add(new Point(0, 1)));
    _loc4_.setLinearVelocity(param1);
    this._owner.world.addActor(_loc4_);
  }
}
