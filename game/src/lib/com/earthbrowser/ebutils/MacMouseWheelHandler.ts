// com.earthbrowser.ebutils.MacMouseWheelHandler
//
// Injects JavaScript into the embedding page through ExternalInterface so that Mac browsers pass the mouse wheel to
// the SWF. The port has no embedding page (ExternalInterface.available is false, DV4), and the runtime delivers the
// wheel itself on every platform (runtime/input.ts). The page script (c_jscode) is not carried over; the stage
// listener is kept as in the original.
import { cast, int } from '../../../../flash/as3';
import { InteractiveObject } from '../../../../flash/display/InteractiveObject';
import type { Stage } from '../../../../flash/display/Stage';
import { MouseEvent } from '../../../../flash/events/MouseEvent';
import { ExternalInterface } from '../../../../flash/external/ExternalInterface';

export class MacMouseWheelHandler {
  private static _currItem: InteractiveObject | null = null;

  private static _clonedEvent: MouseEvent | null = null;

  private static _init = false;

  static init(param1: Stage): void {
    let id: string | null = null;
    const stage = param1;
    if (!MacMouseWheelHandler._init) {
      MacMouseWheelHandler._init = true;
      stage.addEventListener(MouseEvent.MOUSE_MOVE, function (param1: MouseEvent): void {
        MacMouseWheelHandler._currItem = cast(param1.target, InteractiveObject);
        MacMouseWheelHandler._clonedEvent = cast(param1, MouseEvent);
      });
      if (ExternalInterface.available) {
        id = 'eb_' + String(Math.floor(Math.random() * 1000000));
        ExternalInterface.addCallback(id, function (): void {});
        // DV4: the original passes its page script (c_jscode) here.
        ExternalInterface.call('c_jscode');
        ExternalInterface.call('eb.InitMacMouseWheel', id);
        ExternalInterface.addCallback('externalMouseEvent', MacMouseWheelHandler._externalMouseEvent);
      }
    }
  }

  private static _externalMouseEvent = (param1: number): void => {
    const item = MacMouseWheelHandler._currItem;
    const ev = MacMouseWheelHandler._clonedEvent;
    if (Boolean(item) && Boolean(ev)) {
      item!.dispatchEvent(
        new MouseEvent(
          MouseEvent.MOUSE_WHEEL,
          true,
          false,
          ev!.localX,
          ev!.localY,
          null,
          ev!.ctrlKey,
          ev!.altKey,
          ev!.shiftKey,
          ev!.buttonDown,
          int(param1),
        ),
      );
    }
  };
}
