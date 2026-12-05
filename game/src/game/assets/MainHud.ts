// assets.MainHud: class of a library symbol (assets.swf). The asset library links its timeline when the SWF loads.
// Named children are declared without an initialiser (docs/port-conventions.md, "Classes linked to a library symbol").
import { MovieClip } from '../../flash/display/MovieClip';
import { registerClass } from '../../runtime/registry';

export class MainHud extends MovieClip {
  barTazer!: MovieClip;

  barMinigun!: MovieClip;

  barBazooka!: MovieClip;

  waveTitles!: MovieClip;

  buttonPause!: MovieClip;

  barFlamethrower!: MovieClip;

  heightScore!: MovieClip;

  barEnergy!: MovieClip;
}
registerClass('assets.MainHud', MainHud);
