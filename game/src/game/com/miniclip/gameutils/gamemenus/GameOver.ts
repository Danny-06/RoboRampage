// com.miniclip.gameutils.gamemenus.GameOver
import { as } from '../../../../../flash/as3';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { BaseScreen, type AnyClass, type SpriteClass } from './BaseScreen';
import { GameOverGfx } from './gfx/GameOverGfx';
import type { ScreenContainer } from './ScreenContainer';

export class GameOver extends BaseScreen {
  constructor(param1: ScreenContainer, param2: SpriteClass | null = null, param3: AnyClass | null = null) {
    if (!param2) {
      param2 = GameOverGfx;
    }
    super(param1, param2, param3);
  }

  protected override initGFX(): void {
    const _loc1_ = as(this._gfx!.getChildByName('btnBack'), SimpleButton);
    if (_loc1_) {
      _loc1_.addEventListener(MouseEvent.CLICK, this.handleClickBack);
    }
  }
}
