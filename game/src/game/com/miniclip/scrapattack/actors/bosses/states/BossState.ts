// com.miniclip.scrapattack.actors.bosses.states.BossState
//
// `_navTargetID`, `_navElevation` and `_navSpeed` start as plain constants, which ActionScript stores with the
// field and sets when the object is created, before any constructor runs (trap 20). BazookaRetractingState sets
// two of them before super(...), and those values stay. A field initialiser here would run after super() and undo
// them, so the three start values are defaults on the prototype: an object reads them until it sets its own.
// The original reads `_fsm as BossStateMachine`. BossStateMachine creates every boss state, and the states extend
// this class, so a runtime import of it here would put an `extends` inside an import cycle
// (scripts/import-cycles.mjs). The import is type-only and the cast unchecked: a state's machine is always the
// BossStateMachine that created it (init()). NAV_LEFT and NAV_RIGHT work out the higher of two heights and then
// use the first, as in the original.
import { as } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import { EnemyRobotState } from '../../../fsm/EnemyRobotState';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossActor } from '../BossActor';
import type { BossStateMachine } from '../BossStateMachine';

export class BossState extends EnemyRobotState {
  protected static readonly NAV_CENTER = 'center';

  protected static readonly NAV_LEFT = 'left';

  protected static readonly NAV_RIGHT = 'right';

  protected static readonly NAV_HOVER_TARGET = 'hover_target';

  protected static readonly NAV_CHARGE_TARGET = 'charge_target';

  protected static readonly NAV_CHARGE_TARGET_MODERATE = 'charge_target_moderate';

  protected static readonly NAV_ABOVE_TARGET = 'above_target';

  protected _navTargetID!: string;

  protected _navElevation!: number;

  protected _navSpeed!: number;

  constructor(param1: EnemyRobot, param2 = '', param3 = -1) {
    super(param1, param2, param3);
  }

  override update(param1: number): void {
    super.update(param1);
    if (this._owner.target) {
      this.navigate(param1);
    }
  }

  protected navigate(param1: number): void {
    this.fly(this.getNavigationTarget(this._navTargetID), this._navSpeed, param1);
  }

  protected getNavigationTarget(param1: string): Point {
    let _loc3_ = NaN;
    let _loc4_ = NaN;
    const _loc2_ = new Point();
    const owner = this._owner;
    const target = owner.target!;
    const terrain = owner.terrain!;
    switch (param1) {
      case BossState.NAV_HOVER_TARGET:
        _loc2_.x = target.position.x;
        _loc3_ = target.position.y + this._navElevation;
        _loc4_ = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        _loc2_.y = Math.max(_loc3_, _loc4_);
        break;
      case BossState.NAV_CHARGE_TARGET:
        _loc2_.x = target.position.x;
        _loc2_.y = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        if (target.position.y > owner.position.y) {
          _loc2_.y = target.position.y;
        }
        break;
      case BossState.NAV_CHARGE_TARGET_MODERATE:
        _loc2_.x = owner.cage.rectangle.left + 0.5 * owner.cage.rectangle.width;
        _loc2_.y = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        if (target.position.y > owner.position.y) {
          _loc2_.y = target.position.y - 10;
        }
        break;
      case BossState.NAV_CENTER:
        _loc2_.x = owner.cage.rectangle.left + 0.5 * owner.cage.rectangle.width;
        _loc3_ = target.position.y + this._navElevation;
        _loc4_ = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        _loc2_.y = Math.max(_loc3_, _loc4_);
        break;
      case BossState.NAV_LEFT:
        _loc2_.x = owner.cage.rectangle.left - 2;
        _loc3_ = target.position.y + this._navElevation;
        _loc4_ = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        _loc2_.y = Math.max(_loc3_, _loc4_);
        _loc2_.y = _loc3_;
        break;
      case BossState.NAV_RIGHT:
        _loc2_.x = owner.cage.rectangle.right + 2;
        _loc3_ = target.position.y + this._navElevation;
        _loc4_ = terrain.surface.highestElevation + terrain.position.y + this._navElevation;
        _loc2_.y = Math.max(_loc3_, _loc4_);
        _loc2_.y = _loc3_;
        break;
      case BossState.NAV_ABOVE_TARGET:
        _loc2_.x = owner.cage.rectangle.left + 0.5 * owner.cage.rectangle.width;
        if (owner.position.y < target.position.y) {
          _loc2_.y = target.position.y + this._navElevation;
        } else {
          _loc2_.y = this.getNavigationTarget(BossState.NAV_HOVER_TARGET).y;
        }
    }
    return _loc2_;
  }

  protected fly(param1: Point, param2: number, _param3: number): void {
    const _loc4_ = param1.subtract(this._owner.position);
    if (Math.abs(_loc4_.x) < 0.2) {
      _loc4_.x = 0;
    }
    if (Math.abs(_loc4_.y) < 0.2) {
      _loc4_.y = 0;
    }
    _loc4_.normalize(param2);
    this._owner.setLinearVelocity(_loc4_);
  }

  protected get _owner(): BossActor {
    return as(this._character, BossActor)!;
  }

  protected get fsm(): BossStateMachine {
    return this._fsm as BossStateMachine;
  }

  get navTargetID(): string {
    return this._navTargetID;
  }
}

Object.assign(BossState.prototype, { _navTargetID: 'center', _navElevation: -12, _navSpeed: 1 });
