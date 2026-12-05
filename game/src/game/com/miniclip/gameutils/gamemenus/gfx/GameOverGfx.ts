// com.miniclip.gameutils.gamemenus.gfx.GameOverGfx
import { ScreenGfx } from './ScreenGfx';

export class GameOverGfx extends ScreenGfx {
  constructor() {
    super();
    this.addTitle('Game Over');
    this.addBackButton();
  }
}
