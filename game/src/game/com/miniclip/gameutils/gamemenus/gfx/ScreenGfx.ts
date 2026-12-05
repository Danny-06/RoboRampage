// com.miniclip.gameutils.gamemenus.gfx.ScreenGfx
import { uint } from '../../../../../../flash/as3';
import { SimpleButton } from '../../../../../../flash/display/SimpleButton';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { TextFormatAlign } from '../../../../../../flash/text/constants';
import { TextField } from '../../../../../../flash/text/TextField';

export class ScreenGfx extends Sprite {
  protected addTitle(param1: string | null = ''): void {
    const _loc2_ = this.getTextField(true, 26);
    _loc2_.text = param1 ?? '';
    _loc2_.width = 600;
    _loc2_.height = 40;
    _loc2_.y = 10;
    this.addChild(_loc2_);
  }

  protected addBackButton(): void {
    const _loc1_ = this.getButton('btnBack', 'Back to Menu');
    _loc1_.y = 370;
    this.addChild(_loc1_);
  }

  protected getButton(param1: string, param2: string, param3 = 600, param4 = 20): SimpleButton {
    const _loc5_ = new SimpleButton(
      this.getButtonState(param3, param4, 16777215, 0.1, param2),
      this.getButtonState(param3, param4, 16777215, 0.5, param2),
      this.getButtonState(param3, param4, 16777215, 0.75, param2),
      this.getButtonState(param3, param4, 16777215, 1, param2),
    );
    _loc5_.name = param1;
    return _loc5_;
  }

  protected getRectSprite(param1: number, param2: number, param3: number, param4: number): Sprite {
    const _loc5_ = new Sprite();
    _loc5_.graphics.beginFill(uint(param3), param4);
    _loc5_.graphics.drawRect(0, 0, param1, param2);
    _loc5_.graphics.endFill();
    return _loc5_;
  }

  protected getButtonState(
    param1: number,
    param2: number,
    param3: number,
    param4: number,
    param5 = '',
  ): Sprite {
    let _loc7_: TextField;
    const _loc6_ = new Sprite();
    _loc6_.addChild(this.getRectSprite(param1, param2, param3, param4));
    if (param5 != '') {
      _loc7_ = this.getTextField(true);
      _loc7_.text = param5;
      _loc7_.width = param1;
      _loc7_.height = param2;
      _loc6_.addChild(_loc7_);
    }
    return _loc6_;
  }

  protected getTextField(param1 = false, param2 = 12): TextField {
    const _loc3_ = new TextField();
    _loc3_.selectable = false;
    _loc3_.mouseEnabled = false;
    const _loc4_ = _loc3_.getTextFormat();
    _loc4_.font = 'Verdana';
    _loc4_.size = param2;
    _loc4_.color = 16777215;
    _loc4_.bold = param1;
    _loc4_.align = TextFormatAlign.CENTER;
    _loc3_.defaultTextFormat = _loc4_;
    return _loc3_;
  }
}
