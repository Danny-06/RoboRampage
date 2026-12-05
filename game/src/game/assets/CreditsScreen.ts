// assets.CreditsScreen: class of a library symbol (assets.swf). The asset library links its timeline when the SWF loads.
// Named children are declared without an initialiser (docs/port-conventions.md, "Classes linked to a library symbol").
import { Sprite } from '../../flash/display/Sprite';
import type { SimpleButton } from '../../flash/display/SimpleButton';
import { registerClass } from '../../runtime/registry';

export class CreditsScreen extends Sprite {
  btnBack!: SimpleButton;
}
registerClass('assets.CreditsScreen', CreditsScreen);
