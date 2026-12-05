// com.miniclip.scrapattack.rendering.spritecontrollers.RobotSpCtrl
//
// Trap 20: SpriteController's constructor calls setDisplayObject, overridden here to make `_tinter`; `_poses` and
// `_tinter` have no initialiser and are set in preSuper, which runs first. The Dictionary becomes a Map.
// ScrapAttackRenderer is imported for its type only: it imports this class's subclasses, which extend this class
// while the modules load (import cycle rule). So `renderer as ScrapAttackRenderer` is an unchecked cast here; the
// renderer is always one (only ScrapAttackRenderer makes robot sprite controllers).
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { ColorTransform } from '../../../../../../flash/geom/ColorTransform';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { CharacterSpriteCtrl } from '../../../box2dgame/rendering/CharacterSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { BaseRobot } from '../../actors/BaseRobot';
import type { EmitterManager } from '../../particles/core/EmitterManager';
import type { ScrapAttackRenderer } from '../ScrapAttackRenderer';
import { Tinter } from './Tinter';

export class RobotSpCtrl extends CharacterSpriteCtrl {
  protected _poses!: Map<string, MovieClip | null>;

  protected _tinter!: Tinter | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: unknown = null,
  ) {
    preSuper(new.target, (self) => {
      self._poses = new Map();
      self._tinter = null;
    });
    super(param1, param2, param3, param4, param5);
  }

  drawHit(): void {
    const _loc1_ = as(this.actor, BaseRobot)!;
    if (_loc1_.isHit()) {
      this._tinter!.start();
    }
    this._tinter!.update();
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    super.setDisplayObject(param1);
    this.initTinter();
  }

  protected initTinter(): void {
    const _loc1_ = 0.6;
    const _loc2_: DisplayObject[] = [];
    _loc2_.push(this.dspObj!);
    this._tinter = new Tinter(
      new ColorTransform(1 - _loc1_, 1 - _loc1_, 1 - _loc1_, 1, 255 * _loc1_, 0, 0, 0),
      10,
      _loc2_,
    );
  }

  protected addPoseClip(param1: string, param2: DisplayObjectContainer): void {
    this._poses.set(param1, as(param2.getChildByName(param1), MovieClip));
    this._poses.get(param1)!.stop();
  }

  protected get emitterManager(): EmitterManager {
    return (this.renderer as ScrapAttackRenderer).effectsManager.emitterManager;
  }
}
