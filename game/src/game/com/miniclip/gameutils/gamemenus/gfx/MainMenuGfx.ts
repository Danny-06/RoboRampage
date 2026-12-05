// com.miniclip.gameutils.gamemenus.gfx.MainMenuGfx
import { ScreenGfx } from './ScreenGfx';

export class MainMenuGfx extends ScreenGfx {
  constructor() {
    super();
    this.addTitle('Miniclip - Game Menu');
    const _loc1_ = this.getButton('btnPlay', 'PLAY');
    const _loc2_ = this.getButton('btnRestart', 'RESTART');
    const _loc3_ = this.getButton('btnContinue', 'CONTINUE');
    const _loc4_ = this.getButton('btnSelectLevel', 'Select Level');
    const _loc5_ = this.getButton('btnHighscores', 'HIGHSCORES');
    const _loc6_ = this.getButton('btnMiniclip', 'MINICLIP.COM  (link to www.miniclip.com)');
    const _loc7_ = this.getButton('btnMoreGames', 'More Games... (link to www.miniclip.com)');
    const _loc8_ = this.getButton('btnInstructions', 'INSTRUCTIONS');
    const _loc9_ = this.getButton('btnWebmaster', 'Add this game to your site (link to webmasters)');
    const _loc10_ = 60;
    _loc1_.y = _loc10_ + 0;
    _loc2_.y = _loc10_ + 21;
    _loc3_.y = _loc10_ + 42;
    _loc4_.y = _loc10_ + 63;
    _loc5_.y = _loc10_ + 84;
    _loc8_.y = _loc10_ + 105;
    _loc6_.y = _loc10_ + 126;
    _loc7_.y = _loc10_ + 147;
    _loc9_.y = _loc10_ + 168;
    this.addChild(_loc1_);
    this.addChild(_loc2_);
    this.addChild(_loc3_);
    this.addChild(_loc4_);
    this.addChild(_loc5_);
    this.addChild(_loc6_);
    this.addChild(_loc7_);
    this.addChild(_loc8_);
    this.addChild(_loc9_);
  }
}
