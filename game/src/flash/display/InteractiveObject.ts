// flash.display.InteractiveObject: can receive mouse events.
import { DisplayObject } from './DisplayObject';

export class InteractiveObject extends DisplayObject {
  mouseEnabled = true;
  doubleClickEnabled = false;
  tabEnabled = false;
  tabIndex = -1;
}
