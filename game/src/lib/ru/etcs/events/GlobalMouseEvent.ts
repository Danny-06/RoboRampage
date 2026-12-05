// ru.etcs.events.GlobalMouseEvent
//
// The original keeps stageX/stageY in private fields behind overriding getters. The runtime's MouseEvent has plain
// stageX/stageY fields (which TypeScript does not let a getter override), so the constructor sets them; reading
// them gives the same values.
import { int } from '../../../../flash/as3';
import type { InteractiveObject } from '../../../../flash/display/InteractiveObject';
import { MouseEvent } from '../../../../flash/events/MouseEvent';

export class GlobalMouseEvent extends MouseEvent {
  static override readonly MOUSE_UP = 'mouseUp';

  static override readonly MOUSE_DOWN = 'mouseDown';

  static override readonly MOUSE_WHEEL = 'mouseWheel';

  static override readonly MOUSE_MOVE = 'mouseMove';

  constructor(
    param1: string,
    param2 = true,
    param3 = false,
    param4 = 0,
    param5 = 0,
    param6 = 0,
    param7 = 0,
    param8: InteractiveObject | null = null,
    param9 = false,
    param10 = false,
    param11 = false,
    param12 = false,
    param13 = 0,
  ) {
    super(param1, param2, param3, param4, param5, param8, param9, param10, param11, param12, int(param13));
    this.stageX = param6;
    this.stageY = param7;
  }

  override toString(): string {
    return (
      '[GlobalMouseEvent type="' +
      this.type +
      '" bubbles=' +
      String(this.bubbles) +
      ' cancelable=' +
      String(this.cancelable) +
      ' eventPhase=' +
      String(this.eventPhase) +
      ' localX=' +
      String(this.localX) +
      ' localY=' +
      String(this.localY) +
      ' stageX=' +
      String(this.stageX) +
      ' stageY=' +
      String(this.stageY) +
      ' relatedObject=null ctrlKey=' +
      String(this.ctrlKey) +
      ' altKey=' +
      String(this.altKey) +
      ' shiftKey=' +
      String(this.shiftKey) +
      ' delta=' +
      String(this.delta) +
      ']'
    );
  }
}
