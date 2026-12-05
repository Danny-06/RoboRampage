// assets.GameOverScreen: class of a library symbol (assets.swf). The asset library links its timeline when the SWF loads.
// Named children are declared without an initialiser (docs/port-conventions.md, "Classes linked to a library symbol").
import { MovieClip } from '../../flash/display/MovieClip';
import { registerClass } from '../../runtime/registry';

export class GameOverScreen extends MovieClip {}
registerClass('assets.GameOverScreen', GameOverScreen);
