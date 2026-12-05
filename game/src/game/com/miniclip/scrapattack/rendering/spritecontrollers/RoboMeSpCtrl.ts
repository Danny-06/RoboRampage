// com.miniclip.scrapattack.rendering.spritecontrollers.RoboMeSpCtrl
//
// Trap 20: the original sets `_legsLayer`, translates `_weaponTrMatrix` and wraps the avatar before super(...), and
// SpriteController's constructor calls setDisplayObject (→ initTinter) and addToRenderer → update, which read and
// set this class's fields. So every field has no initialiser: the original's initialisers and the pre-super
// statements run in preSuper, in that order. `_legsStandCentral` and `_legsJumping` are set and never read, as in
// the original. In update, `_loc16_` is only set when the weapon has a nozzle and the shell emitter reads it
// anyway, as in the original (a machine gun always has one).
import { as, int, preSuper } from '../../../../../../flash/as3';
import { Bitmap } from '../../../../../../flash/display/Bitmap';
import type { BitmapData } from '../../../../../../flash/display/BitmapData';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { ColorTransform } from '../../../../../../flash/geom/ColorTransform';
import { Matrix } from '../../../../../../flash/geom/Matrix';
import { Point } from '../../../../../../flash/geom/Point';
import { DefaultYome } from '../../../../../assets/DefaultYome';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { GlobalSettings } from '../../GlobalSettings';
import { RoboMe } from '../../actors/robome/RoboMe';
import { Ducking } from '../../actors/robome/states/Ducking';
import { Jumping } from '../../actors/robome/states/Jumping';
import { Bazooka } from '../../gadgets/Bazooka';
import { MachineGun } from '../../gadgets/MachineGun';
import { ShellEjectEmitter } from '../../particles/ShellEjectEmitter';
import { SmokeEmitter } from '../../particles/SmokeEmitter';
import { RobotSpCtrl } from './RobotSpCtrl';
import { Tinter } from './Tinter';

export class RoboMeSpCtrl extends RobotSpCtrl {
  private _weaponContainer!: Sprite | null;

  private _weaponNozzleContainer!: Sprite | null;

  private _legsContainer!: Sprite | null;

  private _jetStream!: MovieClip | null;

  private _legsStandCentral!: MovieClip | null;

  private _legsWalkCycle!: MovieClip | null;

  private _legsHanging!: MovieClip | null;

  private _legsJumping!: MovieClip | null;

  private _currentWeaponClassName!: string;

  private _playheadDir!: number;

  private _standingTmr!: number;

  private _vOffset!: number[];

  private _standingTimeOut!: number;

  private _weaponTrMatrix!: Matrix;

  private _legsDucking!: MovieClip | null;

  private _upperBodySprite!: Sprite | null;

  private _lowerBodySprite!: Sprite | null;

  private _smokeEmitters!: SmokeEmitter[];

  private _smokeEmitterPositions!: Point[];

  private _shellEmitter!: ShellEjectEmitter | null;

  private _legsLayer!: DisplayObjectContainer | null;

  private _playerAvatar!: Bitmap | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: DisplayObjectContainer | null,
    param4: number,
    param5: Actor | null = null,
    param6: unknown = null,
    param7: BitmapData | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._weaponContainer = null;
      self._weaponNozzleContainer = null;
      self._legsContainer = null;
      self._jetStream = null;
      self._legsStandCentral = null;
      self._legsWalkCycle = null;
      self._legsHanging = null;
      self._legsJumping = null;
      self._currentWeaponClassName = '';
      self._playheadDir = 0;
      self._standingTmr = 0;
      self._vOffset = [
        0, 0.25, 0.5, 0.25, -0.75, -2.25, -2.75, -2.5, -1.25, 0.25, 1.75, 3, 3.75, 3, 1.75, 0, -1.5, -2.75,
        -3, -2.5, -1.5, -0.75, -0.5, -0.25,
      ];
      self._standingTimeOut = 30;
      self._weaponTrMatrix = new Matrix();
      self._legsDucking = null;
      self._upperBodySprite = null;
      self._lowerBodySprite = null;
      self._smokeEmitters = [];
      self._smokeEmitterPositions = [];
      self._shellEmitter = null;
      self._legsLayer = null;
      self._playerAvatar = null;
      self._legsLayer = param3;
      self._weaponTrMatrix.translate(-128, -202);
      if (param7) {
        self._playerAvatar = new Bitmap(param7);
      }
    });
    super(param1, param2, param4, param5, param6);
  }

  override update(): void {
    let _loc2_ = NaN;
    let _loc3_: MovieClip | null = null;
    let _loc4_: string | null = null;
    let _loc5_ = 0;
    let _loc6_: MovieClip | null = null;
    let _loc7_ = NaN;
    let _loc8_ = NaN;
    let _loc9_ = 0;
    let _loc10_ = 0;
    let _loc11_ = 0;
    let _loc12_ = 0;
    let _loc13_: Sprite | null = null;
    let _loc14_: MovieClip | null = null;
    let _loc15_: SmokeEmitter | null = null;
    let _loc16_: Point | null = null;
    let _loc17_ = NaN;
    const actor = this.actor!;
    this._upperBodySprite!.x = actor.position.x * this._scale;
    this._upperBodySprite!.y = actor.position.y * this._scale;
    this._upperBodySprite!.rotation = (actor.angle * 180) / Math.PI;
    this._lowerBodySprite!.x = actor.position.x * this._scale;
    this._lowerBodySprite!.y = actor.position.y * this._scale;
    this._lowerBodySprite!.rotation = (actor.angle * 180) / Math.PI;
    const _loc1_ = as(actor, RoboMe)!;
    if (this._gfxInited) {
      const weapon = _loc1_.weapon!;
      _loc2_ = (-weapon.angle * 180) / Math.PI;
      if (_loc2_ < 0) {
        _loc2_ = 360 + _loc2_;
      }
      _loc3_ = this._legsWalkCycle!;
      if (Math.abs(_loc1_.motorSpeed) < 0.3) {
        if (this._playheadDir != 0) {
          this._playheadDir = 0;
        }
        ++this._standingTmr;
        if (this._standingTmr > this._standingTimeOut) {
          this._playheadDir = 0;
          if (_loc3_.currentFrame != 1 && _loc3_.currentFrame != _loc3_.totalFrames) {
            this._playheadDir = _loc3_.currentFrame > _loc3_.totalFrames / 2 ? 1 : -1;
          }
        }
      } else {
        this._standingTmr = 0;
        this._playheadDir = _loc1_.motorSpeed > 0 ? -1 : 1;
      }
      this._jetStream!.visible = false;
      if (_loc1_.jetpack!.burning) {
        this._jetStream!.visible = true;
        _loc3_ = this._legsHanging!;
      } else if (_loc1_.currentState instanceof Jumping) {
        _loc3_ = this._legsHanging!;
      }
      if (_loc1_.currentState instanceof Ducking) {
        _loc3_ = this._legsDucking!;
      }
      if (this._legsContainer!.getChildAt(0) != _loc3_) {
        this._legsContainer!.removeChildAt(0);
        this._legsContainer!.addChild(_loc3_);
        _loc3_.gotoAndStop(1);
      } else if (_loc3_ == this._legsWalkCycle) {
        _loc12_ = int(_loc3_.currentFrame + this._playheadDir);
        if (_loc12_ == 0) {
          _loc12_ = _loc3_.totalFrames;
        }
        if (_loc12_ < 0) {
          _loc12_ = _loc3_.totalFrames + _loc12_;
        }
        if (_loc12_ > _loc3_.totalFrames) {
          _loc12_ -= _loc3_.totalFrames;
        }
        _loc3_.gotoAndStop(_loc12_);
      }
      _loc4_ = this.getWeaponClassName();
      if (this._currentWeaponClassName != _loc4_) {
        this._currentWeaponClassName = _loc4_;
        _loc13_ = as(this.getSymbolInstance(_loc4_), MovieClip);
        _loc14_ = as(_loc13_!.getChildByName('yome'), MovieClip);
        if (_loc14_) {
          if (!this._playerAvatar) {
            this._playerAvatar = new Bitmap(new DefaultYome(30, 30));
          }
          this._playerAvatar.x = this._playerAvatar.y = -15;
          _loc14_.addChild(this._playerAvatar);
        }
        if (_loc13_ instanceof MovieClip) {
          _loc13_.stop();
        }
        if (this._weaponContainer!.numChildren > 0) {
          this._weaponContainer!.removeChildAt(0);
        }
        this._weaponContainer!.addChild(_loc13_!);
        if (this._weaponNozzleContainer!.numChildren > 0) {
          this._weaponNozzleContainer!.removeChildAt(0);
        }
        if (weapon.nozzle != null) {
          this._weaponNozzleContainer!.addChild(weapon.nozzle);
        }
      }
      _loc5_ = int(Math.floor(_loc2_ / 5));
      _loc6_ = as(this._weaponContainer!.getChildAt(0), MovieClip);
      _loc6_!.gotoAndStop(_loc5_ + 1);
      _loc7_ = 0;
      _loc7_ = _loc3_ == this._legsWalkCycle ? Number(this._vOffset[_loc3_.currentFrame - 1]) : 0;
      this._weaponContainer!.y = this._weaponTrMatrix.ty + _loc7_;
      if (_loc3_ == this._legsHanging) {
        _loc3_.rotation = actor.linearVelocity.x * 3;
        this._jetStream!.rotation = _loc3_.rotation;
      }
      this.drawHit();
      _loc8_ = 1 - _loc1_.health / GlobalSettings.roboMeDefaultHealth;
      _loc9_ = 0;
      if (_loc8_ >= 0.5) {
        _loc9_ = int(Math.round((_loc8_ - 0.5) * 8));
      }
      _loc10_ = int(this._smokeEmitters.length);
      _loc11_ = 0;
      while (_loc11_ < _loc10_) {
        _loc15_ = this._smokeEmitters[_loc11_];
        if (_loc11_ < _loc9_) {
          _loc15_.setActive(true);
          _loc15_.x = this.dspObj!.x + this._smokeEmitterPositions[_loc11_].x;
          _loc15_.y = this.dspObj!.y + this._smokeEmitterPositions[_loc11_].y;
          _loc15_.setStrength((_loc8_ - 0.5) * 2 - _loc11_ * 0.05);
        } else {
          _loc15_.setActive(false);
        }
        _loc11_++;
      }
      if (weapon.nozzle != null) {
        _loc16_ = weapon.position.clone();
        _loc17_ = -0.05 + Math.random() * 0.1;
        _loc16_.x += Math.cos(weapon.angle + _loc17_) * weapon.length;
        _loc16_.y += Math.sin(weapon.angle + _loc17_) * weapon.length;
        _loc16_.x *= this._scale;
        _loc16_.y *= this._scale;
        this._weaponNozzleContainer!.x = _loc16_.x;
        this._weaponNozzleContainer!.y = _loc16_.y;
        this._weaponNozzleContainer!.rotation = -_loc2_;
      }
      if (!(weapon instanceof Bazooka)) {
        if (weapon instanceof MachineGun) {
          if (weapon.inUse) {
            this._shellEmitter!.setVelocity(new Point(-2, 0));
            this._shellEmitter!.x = this.dspObj!.x + _loc16_!.x;
            this._shellEmitter!.y = this.dspObj!.y + _loc16_!.y;
            this._shellEmitter!.setActive(true);
          } else {
            this._shellEmitter!.setActive(false);
          }
        }
      }
    }
  }

  protected override initTinter(): void {
    const _loc1_ = 0.6;
    const _loc2_: DisplayObject[] = [];
    _loc2_.push(this._upperBodySprite!);
    _loc2_.push(this._lowerBodySprite!);
    this._tinter = new Tinter(
      new ColorTransform(1 - _loc1_, 1 - _loc1_, 1 - _loc1_, 1, 255 * _loc1_, 0, 0, 0),
      10,
      _loc2_,
    );
  }

  private getWeaponClassName(): string {
    const _loc1_ = as(this.actor, RoboMe)!;
    return _loc1_.weapon!.symbolID + '_' + String(1) + '_A';
  }

  protected override addToRenderer(): void {
    let _loc3_: SmokeEmitter | null = null;
    this._shellEmitter = new ShellEjectEmitter(this._container!);
    this._shellEmitter.setActive(false);
    this.emitterManager.addEmitter(this._shellEmitter);
    super.addToRenderer();
    this._legsLayer!.addChild(this._lowerBodySprite!);
    const _loc1_ = [new Point(-19, -50), new Point(-12, -44), new Point(12, -30), new Point(19, -20)];
    let _loc2_ = 0;
    while (_loc2_ < 4) {
      _loc3_ = new SmokeEmitter(_loc2_ % 2 == 0 ? this._legsLayer! : this._container!);
      this._smokeEmitters.push(_loc3_);
      this._smokeEmitterPositions.push(as(_loc1_[_loc2_], Point)!);
      this.emitterManager.addEmitter(_loc3_);
      _loc2_++;
    }
  }

  protected override removeFromRenderer(): void {
    super.removeFromRenderer();
    if (this._legsLayer!.contains(this._lowerBodySprite)) {
      this._legsLayer!.removeChild(this._lowerBodySprite!);
    }
    let _loc1_ = 0;
    while (_loc1_ < 4) {
      this.emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
      _loc1_++;
    }
    this.emitterManager.removeEmitter(this._shellEmitter!);
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    if (!(param1 instanceof Sprite)) {
      return;
    }
    const _loc2_ = param1;
    this._legsStandCentral = as(_loc2_.getChildByName('legs_stand_central'), MovieClip);
    this._legsWalkCycle = as(_loc2_.getChildByName('legs_walk_cycle'), MovieClip);
    this._legsDucking = as(_loc2_.getChildByName('legs_ducking'), MovieClip);
    this._legsHanging = as(_loc2_.getChildByName('legs_hang_central'), MovieClip);
    this._legsJumping = as(_loc2_.getChildByName('legs_jump_central'), MovieClip);
    this._jetStream = as(_loc2_.getChildByName('jet_stream'), MovieClip);
    const _loc3_ = new Sprite();
    this._upperBodySprite = _loc3_;
    this._lowerBodySprite = new Sprite();
    super.setDisplayObject(_loc3_);
    if (!this._jetStream) {
      return;
    }
    this._jetStream.visible = false;
    this._weaponNozzleContainer = new Sprite();
    this._weaponNozzleContainer.transform.matrix = this._weaponTrMatrix;
    this._weaponContainer = new Sprite();
    this._weaponContainer.transform.matrix = this._weaponTrMatrix;
    this._legsContainer = new Sprite();
    this._legsContainer.addChild(this._legsWalkCycle!);
    this._lowerBodySprite.addChild(this._jetStream);
    this._lowerBodySprite.addChild(this._legsContainer);
    this._upperBodySprite.addChild(this._weaponContainer);
    this._upperBodySprite.addChild(this._weaponNozzleContainer);
    this._gfxInited = true;
  }
}
