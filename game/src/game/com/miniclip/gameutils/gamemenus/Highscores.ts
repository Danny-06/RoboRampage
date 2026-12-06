// com.miniclip.gameutils.gamemenus.Highscores
import { as, int, uint } from '../../../../../flash/as3';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { HighscoreEvent } from '../../../../../services/events';
import { MiniclipGameManager } from '../../../../../services/MiniclipGameManager';
import { BaseScreen, type SpriteClass } from './BaseScreen';
import { HighscoresGfx } from './gfx/HighscoresGfx';
import type { ScreenContainer } from './ScreenContainer';

export class Highscores extends BaseScreen {
  constructor(param1: ScreenContainer, param2: SpriteClass | null = null) {
    if (!param2) {
      param2 = HighscoresGfx;
    }
    super(param1, param2);
    if (MiniclipGameManager.services) {
      MiniclipGameManager.services.addEventListener(HighscoreEvent.CLOSE, this.handleHSBClosed);
    }
  }

  protected override initGFX(): void {
    let _loc1_: SimpleButton | null;
    super.initGFX();
    if (this._gfx) {
      _loc1_ = as(this._gfx.getChildByName('btnBack'), SimpleButton);
      if (_loc1_) {
        _loc1_.addEventListener(MouseEvent.CLICK, this.handleClickBack);
      }
    }
  }

  private handleHSBClosed = (_param1: HighscoreEvent): void => {
    this._container.goToScreen('MainMenu');
  };

  saveScore(param1: number, param2 = 0): void {
    param1 = int(param1);
    param2 = int(param2);
    MiniclipGameManager.services.saveHighscore(param1, uint(param2));
    super.show();
  }

  showHighscores(param1 = 0): void {
    param1 = int(param1);
    MiniclipGameManager.services.showHighscores(uint(param1));
    super.show();
  }
}
