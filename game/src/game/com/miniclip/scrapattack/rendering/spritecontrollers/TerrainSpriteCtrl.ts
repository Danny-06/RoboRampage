// com.miniclip.scrapattack.rendering.spritecontrollers.TerrainSpriteCtrl
//
// Trap 20: ActorSpriteCtrl's pre-super code calls the overridden `actor` setter (which adds handleTerrainChange),
// and SpriteController's constructor calls the overridden setDisplayObject (which reads and sets most fields and
// creates tweens that use handleMotionFinished) and update. So the field initialisers, and the two handlers, are
// set in preSuper; the handlers' bodies are methods (docs/port-conventions.md, as MainMenu's handleClick).
// The original overrides only the setter of `actor`; ActionScript keeps the getter, so it is written out here.
import { as, preSuper } from '../../../../../../flash/as3';
import { Bitmap } from '../../../../../../flash/display/Bitmap';
import { BitmapData } from '../../../../../../flash/display/BitmapData';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { Event } from '../../../../../../flash/events/Event';
import { ColorMatrixFilter } from '../../../../../../flash/filters/ColorMatrixFilter';
import { Point } from '../../../../../../flash/geom/Point';
import { Quadratic } from '../../../../../../fl/motion/easing/Quadratic';
import { Tween } from '../../../../../../fl/transitions/Tween';
import { TweenEvent } from '../../../../../../fl/transitions/TweenEvent';
import { TerrainTexture01 } from '../../../../../assets/TerrainTexture01';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import type { PolygonRenderer } from '../../../gameutils/rendering/PolygonRenderer';
import { Rasterizer } from '../../../gameutils/rendering/Rasterizer';
import { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import { TerrainRenderer } from '../utils/TerrainRenderer';

export class TerrainSpriteCtrl extends ActorSpriteCtrl {
  private _terrain!: TerrainActor | null;

  private _polyrender!: PolygonRenderer | null;

  private _dynamicHeightInfoLine!: Sprite;

  private _currentMaxHeight!: number;

  private _dynamicHeightTween!: Tween | null;

  private _removeTween!: Tween;

  private _heightElevationPoint!: Point | null;

  private _mustDraw!: boolean;

  private _debrisLayer!: Bitmap;

  private _shapeLayer!: Sprite;

  private _saturationFilter!: ColorMatrixFilter;

  private handleTerrainChange!: (param1: Event) => void;

  private handleMotionFinished!: (param1?: Event | null) => void;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._terrain = null;
      self._polyrender = null;
      self._currentMaxHeight = 10000;
      self._dynamicHeightTween = null;
      self._heightElevationPoint = null;
      self._mustDraw = true;
      self._saturationFilter = new ColorMatrixFilter([
        0.4, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0, 1, 0,
      ]);
      self.handleTerrainChange = (e) => self.onTerrainChange(e);
      self.handleMotionFinished = (e = null) => self.onMotionFinished(e);
    });
    super(param1, param2, param3, param4);
    this.dspObj!.cacheAsBitmap = true;
  }

  addDebris(param1: Bitmap): void {
    let _loc6_: BitmapData;
    param1.y -= this.dspObj!.y;
    const _loc2_ = this._saturationFilter.matrix;
    const _loc3_ = 0.2 + Math.random() * 0.3;
    _loc2_[0] = _loc3_;
    _loc2_[6] = _loc3_;
    _loc2_[12] = _loc3_;
    this._saturationFilter.matrix = _loc2_;
    param1.bitmapData!.applyFilter(
      param1.bitmapData!,
      param1.bitmapData!.rect,
      new Point(0, 0),
      this._saturationFilter,
    );
    const _loc4_ = new Rasterizer();
    _loc4_.blit(param1, this._debrisLayer, true);
    const _loc5_ = 700;
    if (this._debrisLayer.height > _loc5_ + 100) {
      _loc6_ = new BitmapData(this._debrisLayer.bitmapData!.width, _loc5_, true, 0);
      _loc6_.copyPixels(this._debrisLayer.bitmapData!, this._debrisLayer.bitmapData!.rect, new Point(0, 0));
      this._debrisLayer.bitmapData = _loc6_;
    }
  }

  override update(): void {
    if (this._mustDraw) {
      this.drawTerrain();
      this.dspObj!.x = (this._terrain!.position.x + this._terrain!.offsetH) * this._scale;
      this.dspObj!.y = this._terrain!.position.y * this._scale;
    }
  }

  override get actor(): Actor | null {
    return super.actor;
  }

  override set actor(param1: Actor | null) {
    super.actor = param1;
    this._terrain = as(param1, TerrainActor);
    this._terrain!.addEventListener(Event.CHANGE, this.handleTerrainChange);
    this._mustDraw = true;
  }

  private onTerrainChange(_param1: Event): void {
    this._mustDraw = true;
    if (this._terrain!.surface.highestElevation < this._currentMaxHeight) {
      this.renderHeightInfo();
      this._currentMaxHeight = this._terrain!.surface.highestElevation;
    }
  }

  private drawTerrain(): void {
    const _loc1_ = 10;
    const _loc2_ = this._terrain!.surface.getPolygonNodes(_loc1_);
    if (this._polyrender) {
      this._polyrender.draw(_loc2_);
    }
    this._mustDraw = false;
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    if (!(param1 instanceof Sprite)) {
      param1 = new Sprite();
    }
    const _loc2_ = as(param1, Sprite)!;
    super.setDisplayObject(param1);
    this._dynamicHeightInfoLine = new Sprite();
    this._dynamicHeightInfoLine.alpha = 0.1;
    this._dynamicHeightInfoLine.graphics.lineStyle(0, 16777215);
    this._dynamicHeightInfoLine.graphics.moveTo(0, 0);
    this._dynamicHeightInfoLine.graphics.lineTo(1200, 0);
    _loc2_.addChild(this._dynamicHeightInfoLine);
    this._debrisLayer = new Bitmap(new BitmapData(600, 100, true, 0));
    this._debrisLayer.x = 300;
    this._debrisLayer.y = 600;
    this._shapeLayer = new Sprite();
    this._shapeLayer.cacheAsBitmap = true;
    _loc2_.addChild(this._shapeLayer);
    _loc2_.addChild(this._debrisLayer);
    this._polyrender = new TerrainRenderer(this._shapeLayer, this._scale);
    this._polyrender.fillColor = 2434341;
    this._polyrender.lineColor = 1052688;
    this._polyrender.lineThickness = 2;
    this._polyrender.bitmapFill = new TerrainTexture01(0, 0);
    this.renderHeightInfo();
  }

  private renderHeightInfo(): void {
    // _loc1_, _loc3_ and _loc4_ are worked out and not used, as in the original.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- see above
    const _loc1_ = as(this.actor, TerrainActor);
    const _loc2_ = 17;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- see above
    const _loc3_ = _loc2_ * this._scale;
    const surface = this._terrain!.surface;
    if (
      this._heightElevationPoint != null &&
      this._heightElevationPoint.y <= surface.highestElevationPoint!.y
    ) {
      return;
    }
    this._heightElevationPoint = surface.highestElevationPoint!.clone();
    if (this._dynamicHeightTween != null) {
      this._dynamicHeightTween.stop();
      this.handleMotionFinished();
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- see above
    const _loc4_ = surface.highestElevationPoint!.x * this._scale;
    const _loc5_ = surface.highestElevationPoint!.y * this._scale;
    const _loc6_ = this._dynamicHeightInfoLine.y == 0 ? _loc5_ + 50 : this._dynamicHeightInfoLine.y;
    this._dynamicHeightTween = new Tween(
      this._dynamicHeightInfoLine,
      'y',
      Quadratic.easeOut,
      _loc6_,
      _loc5_,
      1,
      true,
    );
    this._removeTween = new Tween(null, '', null, 0, 0, 1.5, true);
    this._removeTween.addEventListener(TweenEvent.MOTION_FINISH, this.handleMotionFinished);
  }

  private onMotionFinished(_param1: Event | null = null): void {
    this._removeTween.stop();
    this._removeTween.removeEventListener(TweenEvent.MOTION_FINISH, this.handleMotionFinished);
    this._dynamicHeightInfoLine.y = this._dynamicHeightTween!.finish;
    this._dynamicHeightTween = null;
  }
}
