// com.miniclip.box2dgame.gadgets.BaseWeapon
import { AS3Object, int } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type { CharacterActor } from '../actors/CharacterActor';
import { Projectile } from '../actors/Projectile';
import type { Weapon } from './Weapon';

/** Root of a family with pre-super code (Gun), so it extends AS3Object (trap 20). */
export class BaseWeapon extends AS3Object implements Weapon {
  private _ammunition = -1;

  private _ammunitionSpeed = 16;

  protected _reloadTime = 5;

  protected _actionTime = 1;

  protected _cnt = 0;

  private _position: Point = new Point(0, 0);

  protected _ready = true;

  protected _inUse = false;

  private _length = 0.6;

  private _automaticRepetition = false;

  protected _pushed = false;

  protected _owner: CharacterActor;

  protected _target: Point | null = null;

  protected _shooting = false;

  constructor(param1: CharacterActor) {
    super();
    this._owner = param1;
  }

  /** final */
  step(_param1: number): void {
    if (this._pushed) {
      if (this._ready) {
        this._cnt = 0;
      }
      if (this._cnt == 0) {
        this.perform();
        this._ready = false;
        this._inUse = true;
      }
    }
    if (this._cnt >= this._reloadTime && (this._automaticRepetition || !this._pushed)) {
      this._ready = true;
    }
    if (this._cnt >= this._actionTime) {
      this._inUse = false;
    }
    this._cnt = int(this._cnt + 1);
    this._pushed = false;
    this.onStep();
  }

  protected onStep(): void {}

  /** final */
  activate(param1: Point | null): boolean {
    if (!this._shooting) {
      this._shooting = true;
      this.startShooting();
    }
    this._pushed = true;
    this._target = param1;
    return this._ready;
  }

  switchToThisWeapon(): void {}

  switchToAnotherWeapon(): void {
    this.stopShooting();
  }

  startShooting(): void {}

  stopShooting(): void {
    this._shooting = false;
  }

  protected perform(): boolean {
    return false;
  }

  protected getNewProjectile(): Projectile {
    return new Projectile(this._owner.world);
  }

  get ammunition(): number {
    return this._ammunition;
  }

  set ammunition(param1: number) {
    this._ammunition = param1;
  }

  get ammunitionSpeed(): number {
    return this._ammunitionSpeed;
  }

  set ammunitionSpeed(param1: number) {
    this._ammunitionSpeed = param1;
  }

  get reloadTime(): number {
    return this._reloadTime;
  }

  set reloadTime(param1: number) {
    this._reloadTime = param1;
  }

  get position(): Point {
    return this._position;
  }

  set position(param1: Point) {
    this._position = param1;
  }

  get ready(): boolean {
    return this._ready;
  }

  get automaticRepetition(): boolean {
    return this._automaticRepetition;
  }

  set automaticRepetition(param1: boolean) {
    this._automaticRepetition = param1;
  }

  get length(): number {
    return this._length;
  }

  set length(param1: number) {
    this._length = param1;
  }

  get inUse(): boolean {
    return this._inUse;
  }

  set target(param1: Point | null) {
    this._target = param1;
  }

  get isShooting(): boolean {
    return this._shooting;
  }
}
