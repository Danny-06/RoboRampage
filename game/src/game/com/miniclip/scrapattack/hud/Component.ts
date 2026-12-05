// com.miniclip.scrapattack.hud.Component
import { Sprite } from '../../../../../flash/display/Sprite';

export class Component extends Sprite {
  protected _width = 100;

  protected _height = 100;

  protected redraw(): void {}

  override get width(): number {
    return this._width;
  }

  override set width(param1: number) {
    this._width = param1;
    this.redraw();
  }

  override get height(): number {
    return this._height;
  }

  override set height(param1: number) {
    this._height = param1;
    this.redraw();
  }
}
