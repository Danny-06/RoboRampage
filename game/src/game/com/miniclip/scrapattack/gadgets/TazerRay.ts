// com.miniclip.scrapattack.gadgets.TazerRay
//
// An actor without bodies that holds one lightning ray of the tazer: where it starts (an actor and an offset), the
// actor it ends on (none for a ray into the air), its length and angle. step does nothing: TazerTargetFinder sets
// the values and TazerRaySpCtrl draws them. BaseActor's constructor calls nothing this class overrides.
import { uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../box2dgame/actors/Actor';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import type { World } from '../../box2dgame/World';

export class TazerRay extends BaseActor {
  private _animateConnectionDelaySeconds = NaN;

  private _animateConnectionLengthSeconds = NaN;

  private _startTargetActor: Actor | null = null;

  private _startTargetOffset: Point | null = null;

  private _endTargetActor: Actor | null = null;

  private _rayLength = NaN;

  private _rayRotation = NaN;

  private _gunLevel = 0;

  private _showLightningBallAtOrigin = false;

  constructor(param1: World | null, param2: Box2D.Dynamics.b2FilterData | null = null) {
    super(param1, param2);
    this.symbolID = 'LightningAsset';
    this._animateConnectionDelaySeconds = 0;
    this._animateConnectionLengthSeconds = 0;
    this._startTargetOffset = new Point(0, 0);
    this._gunLevel = 1;
    this._showLightningBallAtOrigin = false;
  }

  override step(_param1: number): void {}

  get startTargetActor(): Actor | null {
    return this._startTargetActor;
  }

  set startTargetActor(param1: Actor | null) {
    this._startTargetActor = param1;
  }

  get endTargetActor(): Actor | null {
    return this._endTargetActor;
  }

  set endTargetActor(param1: Actor | null) {
    this._endTargetActor = param1;
  }

  get rayLength(): number {
    return this._rayLength;
  }

  set rayLength(param1: number) {
    this._rayLength = param1;
  }

  get rayRotation(): number {
    return this._rayRotation;
  }

  set rayRotation(param1: number) {
    this._rayRotation = param1;
  }

  get animateConnectionDelaySeconds(): number {
    return this._animateConnectionDelaySeconds;
  }

  set animateConnectionDelaySeconds(param1: number) {
    this._animateConnectionDelaySeconds = param1;
  }

  get animateConnectionLengthSeconds(): number {
    return this._animateConnectionLengthSeconds;
  }

  set animateConnectionLengthSeconds(param1: number) {
    this._animateConnectionLengthSeconds = param1;
  }

  get startTargetOffset(): Point {
    return this._startTargetOffset!;
  }

  set startTargetOffset(param1: Point) {
    this._startTargetOffset = param1;
  }

  get gunLevel(): number {
    return this._gunLevel;
  }

  set gunLevel(param1: number) {
    this._gunLevel = uint(param1);
  }

  get showLightningBallAtOrigin(): boolean {
    return this._showLightningBallAtOrigin;
  }

  set showLightningBallAtOrigin(param1: boolean) {
    this._showLightningBallAtOrigin = param1;
  }
}
