// com.miniclip.gameutils.gamemenus.gfx.HighscoresGfx
import { ScreenGfx } from './ScreenGfx';

export class HighscoresGfx extends ScreenGfx {
  constructor() {
    super();
    this.addTitle('PET 2.0 - Highscores');
    this.addBackButton();
  }
}
