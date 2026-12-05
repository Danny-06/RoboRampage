// com.miniclip.scrapattack.particles.core.Emitter
//
// EventDispatcher's constructor calls nothing that Emitter or its subclasses override, so the field initialisers
// stay on the fields. `new Date().getTime()` is dateNow() (DV2).
import { int } from '../../../../../../flash/as3';
import { BitmapData } from '../../../../../../flash/display/BitmapData';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { Event } from '../../../../../../flash/events/Event';
import { EventDispatcher } from '../../../../../../flash/events/EventDispatcher';
import { Point } from '../../../../../../flash/geom/Point';
import { Rectangle } from '../../../../../../flash/geom/Rectangle';
import { dateNow } from '../../../../../../flash/utils/timing';
import { BitmapParticle } from './BitmapParticle';
import type { IParticle } from './IParticle';
import { ParticleController } from './ParticleController';
import { ParticleModel } from './ParticleModel';

export class Emitter extends EventDispatcher {
  private static ID_COUNT = 0;

  static readonly INTERVAL_ONCE = -1;

  private _id = ++Emitter.ID_COUNT;

  private _container: DisplayObjectContainer;

  private _last = NaN;

  private _active = true;

  protected _interval = 80;

  protected _particlesPerPulse = 1;

  protected _velocity: Point = new Point(0, 0);

  protected _strength = 1;

  protected _spawnArea: Rectangle = new Rectangle(-2, -2, 4, 4);

  x = 0;

  y = 0;

  constructor(param1: DisplayObjectContainer) {
    super();
    this._container = param1;
    this._last = dateNow();
  }

  setInterval(param1: number): void {
    this._interval = int(param1);
  }

  setStrength(param1: number): void {
    this._strength = param1;
  }

  getStrength(): number {
    return this._strength;
  }

  setVelocity(param1: Point): void {
    this._velocity = param1;
  }

  setActive(param1: boolean): void {
    this._active = param1;
  }

  protected getSpawnArea(): Rectangle {
    return this._spawnArea;
  }

  update(): void {
    let _loc2_ = 0;
    let _loc3_ = NaN;
    if (!this._active) {
      return;
    }
    const _loc1_ = dateNow();
    if (_loc1_ - this._last > this._interval) {
      _loc2_ = 0;
      while (_loc2_ < this._particlesPerPulse) {
        this.createParticle();
        _loc2_++;
      }
      _loc3_ = _loc1_ - this._last - this._interval;
      if (_loc3_ > this._interval) {
        _loc3_ = 0;
      }
      this._last = _loc1_ - _loc3_;
    }
    if (this._interval == Emitter.INTERVAL_ONCE) {
      this._active = false;
      this.dispatchEvent(new Event(Event.COMPLETE));
    }
  }

  protected createParticle(): void {
    const _loc1_ = this.createController();
    if (_loc1_ == null) {
      return;
    }
    const _loc2_ = this.createModel();
    if (_loc2_ == null) {
      return;
    }
    const _loc3_ = this.createView();
    _loc1_.setModel(_loc2_);
    _loc1_.setDisplayObject(_loc3_);
    this._container.addChild(_loc3_.getDisplayObject());
    _loc3_.update(_loc2_);
  }

  protected createController(): ParticleController | null {
    return new ParticleController();
  }

  protected createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.velocity.x = -2 + Math.random() * 4;
    _loc1_.velocity.y = -1 - Math.random() * 2;
    _loc1_.damping.x = 0.96;
    _loc1_.position.x = this.x + this._spawnArea.x + Math.random() * this._spawnArea.width;
    _loc1_.position.y = this.y + this._spawnArea.y + Math.random() * this._spawnArea.height;
    _loc1_.deltaAlpha = -0.02 - Math.random() * 0.01 * (1 - this._strength);
    _loc1_.deltaScale = 0.001 + Math.random() * 0.005 * this._strength;
    _loc1_.scale = 0.1 + Math.random() * 0.2;
    _loc1_.startLife = 40;
    return _loc1_;
  }

  protected createView(): IParticle {
    const _loc1_ = new BitmapData(2, 2, true, 4294901760);
    return new BitmapParticle(_loc1_);
  }

  get id(): number {
    return this._id;
  }
}
