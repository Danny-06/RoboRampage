// com.miniclip.scrapattack.rendering.spritecontrollers.BossSpCtrl
//
// Trap 20: SpriteController's constructor calls setDisplayObject, which reads the two emitter lists and sets the
// weapon container, the shoulder saw clips and `_currentPose`. The original sets `_smokeContainer` before
// super(...); it and the field initialisers run in preSuper. `_smokeContainer` is never read: the smoke goes into
// the sprite controller's own container, as in the original. A pose without a library symbol (`Boss.GunIdle`,
// `Boss.FlameIdle`, `Boss.BazookaIdle`) gives a plain Sprite, which is no MovieClip, so the weapon clip stays as it
// was, as in the original. `x as Robot` is an interface cast (asA).
import { as, asA, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { Point } from '../../../../../../flash/geom/Point';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { GlobalSettings } from '../../GlobalSettings';
import { BossActor } from '../../actors/bosses/BossActor';
import type { BossState } from '../../actors/bosses/states/BossState';
import { Robot } from '../../actors/Robot';
import { SmokeEmitter } from '../../particles/SmokeEmitter';
import { BossBazookaCtrl } from './bossweapon/BossBazookaCtrl';
import { BossFlameCtrl } from './bossweapon/BossFlameCtrl';
import { BossGunCtrl } from './bossweapon/BossGunCtrl';
import type { BossWeaponCtrl } from './bossweapon/BossWeaponCtrl';
import { RobotSpCtrl } from './RobotSpCtrl';

export class BossSpCtrl extends RobotSpCtrl {
  private _weaponContainer!: Sprite | null;

  private _currentPose!: string;

  private _shoulderSawLeft!: MovieClip | null;

  private _shoulderSawRight!: MovieClip | null;

  private _weaponCtrl!: BossWeaponCtrl | null;

  private _smokeContainer!: DisplayObjectContainer | null;

  private _smokeEmitters!: SmokeEmitter[];

  private _smokeEmitterPositions!: Point[];

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: DisplayObjectContainer | null,
    param4: number,
    param5: Actor | null = null,
    param6: unknown = null,
  ) {
    preSuper(new.target, (self) => {
      self._weaponCtrl = null;
      self._smokeEmitters = [];
      self._smokeEmitterPositions = [];
      self._smokeContainer = param3;
    });
    super(param1, param2, param4, param5, param6);
  }

  override update(): void {
    let _loc4_ = 0;
    let _loc5_: string | null = null;
    let _loc6_: MovieClip | null = null;
    let _loc7_: SmokeEmitter | null = null;
    super.update();
    const _loc1_ = asA<Robot>(this.actor, Robot)!.getPose();
    if (_loc1_ != this._currentPose) {
      this._currentPose = _loc1_;
      _loc5_ = this.actor!.symbolID + '.' + _loc1_;
      _loc6_ = as(this.getSymbolInstance(_loc5_), MovieClip);
      if (_loc6_) {
        if (this._weaponContainer!.numChildren > 0) {
          this._weaponContainer!.removeChildAt(0);
        }
        this._weaponContainer!.addChild(_loc6_);
        this._weaponCtrl = this.getBossWeaponCtrl(_loc6_, as(this.actor, BossActor)!.currentState);
      }
    }
    this.drawShoulderSaws();
    if (this._weaponCtrl) {
      this._weaponCtrl.update();
    }
    this.drawHit();
    const _loc2_ = 1 - this.actor!.health / GlobalSettings.bossDefaultHealth;
    const _loc3_ = Math.round(_loc2_ * 4);
    _loc4_ = 0;
    while (_loc4_ < this._smokeEmitters.length) {
      _loc7_ = this._smokeEmitters[_loc4_];
      if (_loc4_ < _loc3_) {
        _loc7_.setActive(true);
        _loc7_.x = this.dspObj!.x + this._smokeEmitterPositions[_loc4_].x;
        _loc7_.y = this.dspObj!.y + this._smokeEmitterPositions[_loc4_].y;
        _loc7_.setStrength(_loc2_ - _loc4_ * 0.05);
      } else {
        _loc7_.setActive(false);
      }
      _loc7_.update();
      _loc4_++;
    }
  }

  private getBossWeaponCtrl(param1: Sprite, param2: BossState): BossWeaponCtrl | null {
    let _loc3_: BossWeaponCtrl | null = null;
    switch (param2.pose) {
      case 'BazookaAttack':
        _loc3_ = new BossBazookaCtrl(param1, param2);
        break;
      case 'FlameAttack':
        _loc3_ = new BossFlameCtrl(param1, param2);
        break;
      case 'GunAttack':
        _loc3_ = new BossGunCtrl(param1, param2);
    }
    return _loc3_;
  }

  private drawShoulderSaws(): void {
    const _loc1_ = as(this.actor, BossActor)!.shoulderSawLeft;
    const _loc2_ = as(this.actor, BossActor)!.shoulderSawRight;
    if (Boolean(_loc1_ && _loc2_) && Boolean(this._shoulderSawLeft) && Boolean(this._shoulderSawRight)) {
      const left = this._shoulderSawLeft!;
      const right = this._shoulderSawRight!;
      if (_loc1_.turnedOn) {
        left.play();
        left.visible = true;
        left.x = _loc1_.currentPos.x * this._scale;
        left.y = _loc1_.currentPos.y * this._scale;
      } else {
        left.stop();
        left.visible = false;
      }
      if (_loc2_.turnedOn) {
        right.play();
        right.visible = true;
        right.x = _loc2_.currentPos.x * this._scale;
        right.y = _loc2_.currentPos.y * this._scale;
      } else {
        right.stop();
        right.visible = false;
      }
    }
  }

  protected override removeFromRenderer(): void {
    super.removeFromRenderer();
    let _loc1_ = 0;
    while (_loc1_ < 4) {
      this.emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
      _loc1_++;
    }
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    let _loc5_: SmokeEmitter | null = null;
    super.setDisplayObject(param1);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- looked up and never used, as in the original
    const _loc2_ = as(as(this.dspObj, Sprite)!.getChildByName('body'), Sprite);
    this._weaponContainer = as(as(this.dspObj, Sprite)!.getChildByName('weapon'), Sprite);
    this._shoulderSawLeft = as(as(this.dspObj, Sprite)!.getChildByName('left_saw'), MovieClip);
    this._shoulderSawRight = as(as(this.dspObj, Sprite)!.getChildByName('right_saw'), MovieClip);
    this._currentPose = '';
    const _loc3_ = [new Point(137, 41), new Point(-138, 45), new Point(-50, -40), new Point(25, -30)];
    let _loc4_ = 0;
    while (_loc4_ < 4) {
      _loc5_ = new SmokeEmitter(this._container!);
      _loc5_.setScale(1.5);
      this._smokeEmitters.push(_loc5_);
      this._smokeEmitterPositions.push(_loc3_[_loc4_]);
      this.emitterManager.addEmitter(_loc5_);
      _loc4_++;
    }
  }
}
