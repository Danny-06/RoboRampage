// com.miniclip.scrapattack.gadgets.JetPack
import { Point } from '../../../../../flash/geom/Point';
import type { Gadget } from '../../box2dgame/gadgets/Gadget';
import type { LandRobot } from '../actors/LandRobot';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';

export class JetPack implements Gadget {
  private _owner: LandRobot | null = null;

  private _fuelConsumption: number;

  private _fuelRegeneration: number;

  private _fuelMax: number;

  private _fuel: number;

  private _impulse: number;

  private _activated = false;

  constructor(param1: number, param2: number, param3: number, param4: number, param5: number) {
    this._impulse = param1;
    this._fuel = param2;
    this._fuelMax = param3;
    this._fuelConsumption = param4;
    this._fuelRegeneration = param5;
  }

  attachTo(param1: LandRobot): void {
    this._owner = param1;
  }

  step(_param1: number): void {
    if (!this._owner) {
      return;
    }
    if (this._activated) {
      if (this._fuel > 0) {
        this._owner.applyImpulse(new Point(0, -this._impulse), this._owner.position);
        if (this._owner.linearVelocity.y < -5) {
          this._owner.setLinearVelocity(new Point(this._owner.linearVelocity.x, -5));
        }
        this._fuel = Math.max(this._fuel - this._fuelConsumption, 0);
      } else {
        this._owner.world.requestSoundEffectStop(ScrapAttackAudio.JET_PACK_01);
      }
    } else {
      this._fuel = Math.min(this._fuel + this._fuelRegeneration, this._fuelMax);
      if (this._owner.onGround) {
        this._fuel = this._fuelMax;
      }
    }
  }

  activate(param1 = false): void {
    if (param1 != this._activated) {
      if (param1) {
        this._owner!.world.requestSoundEffect(ScrapAttackAudio.JET_PACK_01);
      } else {
        this._owner!.world.requestSoundEffectStop(ScrapAttackAudio.JET_PACK_01);
      }
    }
    this._activated = param1;
  }

  topUp(): void {
    this._fuel = this._fuelMax;
  }

  get activated(): boolean {
    return this._activated;
  }

  get burning(): boolean {
    return this._activated && this._fuel > 0;
  }

  get fuelMax(): number {
    return this._fuelMax;
  }

  get fuel(): number {
    return this._fuel;
  }
}
