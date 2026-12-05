// assets.MainMenuScreen: class of a library symbol (assets.swf). The asset library links its timeline when the SWF loads.
// Named children are declared without an initialiser (docs/port-conventions.md, "Classes linked to a library symbol").
import { Sprite } from '../../flash/display/Sprite';
import type { MovieClip } from '../../flash/display/MovieClip';
import type { SimpleButton } from '../../flash/display/SimpleButton';
import type { TextField } from '../../flash/text/TextField';
import { registerClass } from '../../runtime/registry';

export class MainMenuScreen extends Sprite {
  dropship!: MovieClip;

  btnPlayAnimation!: SimpleButton;

  btnPlayMoreGames!: SimpleButton;

  btnDownloadWallpapers!: SimpleButton;

  txtVersion!: TextField;

  robome!: MovieClip;

  btnCredits!: SimpleButton;

  btnHighscores!: SimpleButton;
}
registerClass('assets.MainMenuScreen', MainMenuScreen);
