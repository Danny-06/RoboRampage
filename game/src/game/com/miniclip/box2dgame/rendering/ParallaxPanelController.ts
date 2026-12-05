// com.miniclip.box2dgame.rendering.ParallaxPanelController
import { preSuper } from '../../../../../flash/as3';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Point } from '../../../../../flash/geom/Point';
import type { Renderer } from './Renderer';
import type { RendererCamera } from './RendererCamera';
import { SpriteController } from './SpriteController';

export class ParallaxPanelController extends SpriteController {
  private _position!: Point;

  private _depth!: number;

  private _camera!: RendererCamera | null;

  constructor(
    param1: Renderer,
    param2: DisplayObjectContainer,
    param3: DisplayObject,
    param4: Point | null = null,
    param5 = 0,
  ) {
    if (!param4) {
      param4 = new Point(0, 0);
    }
    const position = param4;
    preSuper(new.target, (self) => {
      self._camera = null;
      self._position = position;
      self._depth = param5;
    });
    super(param1, param2, param3);
  }

  override update(): void {
    if (this._camera) {
      this.dspObj!.x = this._position.x + this._camera.position.x / this._depth;
      this.dspObj!.y = this._position.y + this._camera.position.y / this._depth;
    }
  }

  get camera(): RendererCamera | null {
    return this._camera;
  }

  set camera(param1: RendererCamera | null) {
    this._camera = param1;
  }
}
