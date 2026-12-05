// com.miniclip.scrapattack.particles.core.EmitterManager
import { as, type Class } from '../../../../../../flash/as3';
import { Event } from '../../../../../../flash/events/Event';
import { Emitter } from './Emitter';

export class EmitterManager {
  private _emitters: Emitter[];

  private _enabled = true;

  constructor() {
    this._emitters = [];
  }

  addEmitter(param1: Emitter): void {
    if (!this._enabled) {
      return;
    }
    this._emitters.push(param1);
    param1.addEventListener(Event.COMPLETE, this.handleEmitterComplete);
  }

  removeEmitter(param1: Emitter): boolean {
    const _loc2_ = this._emitters.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      if (this._emitters[_loc3_].id == param1.id) {
        this._emitters.splice(_loc3_, 1);
        return true;
      }
      _loc3_++;
    }
    return false;
  }

  update(): void {
    if (!this._enabled) {
      return;
    }
    const _loc1_ = this._emitters.concat();
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc1_[_loc3_].update();
      _loc3_++;
    }
  }

  private handleEmitterComplete = (param1: Event): void => {
    const _loc2_ = as(param1.target, Emitter)!;
    _loc2_.removeEventListener(Event.COMPLETE, this.handleEmitterComplete);
    this.removeEmitter(_loc2_);
  };

  set enabled(param1: boolean) {
    this._enabled = param1;
  }

  get enabled(): boolean {
    return this._enabled;
  }

  // Never called in the original either.
  private debugCount(param1: Class): number {
    let _loc2_ = 0;
    const _loc3_ = this._emitters.length;
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      if (this._emitters[_loc4_] instanceof param1) {
        _loc2_++;
      }
      _loc4_++;
    }
    return _loc2_;
  }
}
