// com.miniclip.scrapattack.controllers.HeroController
//
// The key tables are untyped Objects in the original; here records of key code and of flag by name.
// HERO_DUAL_DEFINITIONS reads InputManager.MOUSE_LEFT, a constant of a module outside every import cycle.
import { as } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import { Keyboard } from '../../../../../flash/ui/Keyboard';
import { InputManager } from '../../../../InputManager';
import type { Action } from '../../box2dgame/actions/Action';
import { Jump } from '../../box2dgame/actions/Jump';
import { Shoot } from '../../box2dgame/actions/Shoot';
import { Stand } from '../../box2dgame/actions/Stand';
import { StopShooting } from '../../box2dgame/actions/StopShooting';
import { Walk } from '../../box2dgame/actions/Walk';
import { Aim } from '../actions/Aim';
import { ChangeWeapon } from '../actions/ChangeWeapon';
import { Duck } from '../actions/Duck';
import { JetPackAction } from '../actions/JetPackAction';
import { RoboMe } from '../actors/robome/RoboMe';
import { Ducking } from '../actors/robome/states/Ducking';
import { CharacterController } from './CharacterController';

type KeyDefinitions = Record<string, number>;

export class HeroController extends CharacterController {
  static readonly HERO_DUAL_DEFINITIONS: KeyDefinitions = {
    left: Keyboard.LEFT,
    right: Keyboard.RIGHT,
    up: Keyboard.UP,
    down: Keyboard.DOWN,
    altLeft: 65,
    altRight: 68,
    altUp: 87,
    altDown: 83,
    alt2Left: 100,
    alt2Right: 102,
    alt2Up: 104,
    alt2Down: 98,
    action: InputManager.MOUSE_LEFT,
    altAction: InputManager.MOUSE_LEFT,
    weaponPrev: Keyboard.DELETE,
    weaponNext: Keyboard.PAGE_DOWN,
    altWeaponPrev: 81,
    altWeaponNext: 69,
  };

  protected _definitions: KeyDefinitions = {};

  protected _allowed: Record<string, boolean> = {
    up: true,
    left: true,
    right: true,
    down: true,
    weapon: true,
  };

  protected _lastMouseLeftState = false;

  constructor(param1: KeyDefinitions | null = null) {
    super();
    this.init(param1);
  }

  private init(param1: KeyDefinitions | null = null): void {
    if (param1 == null) {
      param1 = HeroController.HERO_DUAL_DEFINITIONS;
    }
    this._definitions = param1;
  }

  override step(_param1: number): void {
    let _loc2_: Action | null = null;
    if (this.robome.currentState instanceof Ducking) {
      _loc2_ = this.stepOnGround();
    } else {
      _loc2_ = this.robome.onGround ? this.stepOnGround() : this.stepOnAir();
    }
    if (!_loc2_) {
      _loc2_ = this.stepWalking();
    }
    if (_loc2_) {
      this._character!.performAction(_loc2_);
    }
    this.stepAction();
    this.stepWeapons();
  }

  private stepOnGround(): Action | null {
    const d = this._definitions;
    let _loc1_: Action | null = null;
    const _loc2_ = InputManager.isDown(d.up) || InputManager.isDown(d.altUp) || InputManager.isDown(d.alt2Up);
    const _loc3_ =
      InputManager.isDown(d.down) || InputManager.isDown(d.altDown) || InputManager.isDown(d.alt2Down);
    if (_loc2_) {
      if (this._allowed.up) {
        _loc1_ = new Jump();
      }
      this._allowed.up = false;
    } else {
      this._allowed.up = true;
      if (_loc3_) {
        if (!(this.robome.currentState instanceof Ducking)) {
          _loc1_ = new Duck();
        }
      } else if (this.robome.currentState instanceof Ducking) {
        _loc1_ = new Stand();
      }
    }
    this._character!.performAction(new JetPackAction(false));
    return _loc1_;
  }

  private stepOnAir(): Action | null {
    const d = this._definitions;
    let _loc3_ = false;
    let _loc1_ = false;
    if (this._character!.linearVelocity.y > 0 || as(this._character, RoboMe)!.jetpack!.activated) {
      _loc3_ = InputManager.isDown(d.up) || InputManager.isDown(d.altUp) || InputManager.isDown(d.alt2Up);
      _loc1_ = _loc3_;
    }
    const _loc2_ =
      InputManager.isDown(d.down) || InputManager.isDown(d.altDown) || InputManager.isDown(d.alt2Down);
    if (_loc2_) {
      if (!(this.robome.currentState instanceof Ducking)) {
        this._character!.performAction(new Duck());
      }
    }
    this._character!.performAction(new JetPackAction(_loc1_));
    return null;
  }

  private stepWalking(): Action | null {
    const d = this._definitions;
    let _loc1_: Action | null = null;
    const _loc2_ =
      InputManager.isDown(d.right) || InputManager.isDown(d.altRight) || InputManager.isDown(d.alt2Right);
    const _loc3_ =
      InputManager.isDown(d.left) || InputManager.isDown(d.altLeft) || InputManager.isDown(d.alt2Left);
    if (!(this.robome.currentState instanceof Ducking)) {
      _loc1_ = new Stand();
      if (_loc3_ && !_loc2_) {
        _loc1_ = new Walk(-1);
      }
      if (_loc2_ && !_loc3_) {
        _loc1_ = new Walk(1);
      }
    }
    return _loc1_;
  }

  private stepAction(): void {
    const _loc1_: Point = InputManager.getMousePosition();
    _loc1_.x /= InputManager.renderScale;
    _loc1_.y /= InputManager.renderScale;
    const _loc2_ =
      InputManager.isDown(this._definitions.action) || InputManager.isDown(this._definitions.altAction);
    const _loc3_: Action = _loc2_ ? new Shoot(_loc1_) : new Aim(_loc1_);
    if (this._lastMouseLeftState == true && _loc2_ == false) {
      this._lastMouseLeftState = false;
      this._character!.performAction(new StopShooting());
    }
    this._lastMouseLeftState = _loc2_;
    this._character!.performAction(_loc3_);
  }

  private stepWeapons(): void {
    const d = this._definitions;
    const _loc1_ = InputManager.isDown(d.weaponPrev) || InputManager.isDown(d.altWeaponPrev);
    const _loc2_ = InputManager.isDown(d.weaponNext) || InputManager.isDown(d.altWeaponNext);
    if (this._allowed.weapon) {
      if (_loc2_) {
        this._character!.performAction(new ChangeWeapon(1));
        this._allowed.weapon = false;
      }
      if (_loc1_) {
        this._character!.performAction(new ChangeWeapon(-1));
        this._allowed.weapon = false;
      }
    }
    if (!_loc1_ && !_loc2_) {
      this._allowed.weapon = true;
    }
    const _loc3_ = InputManager.getMouseWheelDelta();
    if (_loc3_ != 0) {
      this._character!.performAction(new ChangeWeapon(_loc3_ / Math.abs(_loc3_)));
    }
  }

  private get robome(): RoboMe {
    return as(this._character, RoboMe)!;
  }
}
