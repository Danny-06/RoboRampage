// ru.etcs.ui.GlobalMouse
//
// DV4: the original's init() loads a small helper SWF from a hex string (Loader.loadBytes) and creates a
// LocalConnection for it, so that mouse events from outside the Flash window could reach the game. Its
// completeHandler never connects or sets a client, so no event ever arrived; the four *Handler functions were
// never called. The port leaves out the helper SWF and the LocalConnection and keeps the dispatcher, so the
// game's listeners are registered and, as in the original, never called.
import { EventDispatcher, type Listener } from '../../../../flash/events/EventDispatcher';
import type { Event } from '../../../../flash/events/Event';
import { dateNow } from '../../../../flash/utils/timing';
import { GlobalMouseEvent } from '../events/GlobalMouseEvent';

export class GlobalMouse {
  private static dispatcher: EventDispatcher | null = null;

  private static connectionName: string | null = null;

  private static initialized = false;

  private static init(): void {
    if (GlobalMouse.initialized) {
      return;
    }
    // DV4: the helper SWF (Loader.loadBytes) and its LocalConnection are left out.
    GlobalMouse.dispatcher = new EventDispatcher();
    GlobalMouse.connectionName = 'mouseLC_' + String(dateNow());
    GlobalMouse.initialized = true;
  }

  static mouseUpHandler(param1: string | null = null): void {
    const _loc2_ = param1!.split(',');
    const _loc3_ = Number(_loc2_[0]);
    const _loc4_ = Number(_loc2_[1]);
    const _loc5_ = new GlobalMouseEvent(
      GlobalMouseEvent.MOUSE_UP,
      true,
      false,
      _loc3_,
      _loc4_,
      _loc3_,
      _loc4_,
      null,
      false,
      false,
      false,
      false,
      0,
    );
    GlobalMouse.dispatcher!.dispatchEvent(_loc5_);
  }

  static mouseDownHandler(param1: string | null = null): void {
    const _loc2_ = param1!.split(',');
    const _loc3_ = Number(_loc2_[0]);
    const _loc4_ = Number(_loc2_[1]);
    const _loc5_ = new GlobalMouseEvent(
      GlobalMouseEvent.MOUSE_DOWN,
      true,
      false,
      _loc3_,
      _loc4_,
      _loc3_,
      _loc4_,
      null,
      false,
      false,
      false,
      false,
      0,
    );
    GlobalMouse.dispatcher!.dispatchEvent(_loc5_);
  }

  static mouseWheelHandler(param1: string | null = null): void {
    const _loc2_ = param1!.split(',');
    const _loc3_ = Number(_loc2_[0]);
    const _loc4_ = Number(_loc2_[1]);
    const _loc5_ = Number(_loc2_[2]);
    const _loc6_ = new GlobalMouseEvent(
      GlobalMouseEvent.MOUSE_WHEEL,
      true,
      false,
      _loc3_,
      _loc4_,
      _loc3_,
      _loc4_,
      null,
      false,
      false,
      false,
      false,
      _loc5_,
    );
    GlobalMouse.dispatcher!.dispatchEvent(_loc6_);
  }

  static mouseMoveHandler(param1: string | null = null): void {
    const _loc2_ = param1!.split(',');
    const _loc3_ = Number(_loc2_[0]);
    const _loc4_ = Number(_loc2_[1]);
    const _loc5_ = new GlobalMouseEvent(
      GlobalMouseEvent.MOUSE_MOVE,
      true,
      false,
      _loc3_,
      _loc4_,
      _loc3_,
      _loc4_,
      null,
      false,
      false,
      false,
      false,
      0,
    );
    GlobalMouse.dispatcher!.dispatchEvent(_loc5_);
  }

  static addEventListener(
    param1: string,
    param2: Listener,
    param3 = false,
    param4 = 0,
    _param5 = false,
  ): void {
    GlobalMouse.init();
    GlobalMouse.dispatcher!.addEventListener(param1, param2, param3, param4);
  }

  static dispatchEvent(param1: Event): boolean {
    GlobalMouse.init();
    return GlobalMouse.dispatcher!.dispatchEvent(param1);
  }

  static hasEventListener(param1: string): boolean {
    GlobalMouse.init();
    return GlobalMouse.dispatcher!.hasEventListener(param1);
  }

  static removeEventListener(param1: string, param2: Listener, param3 = false): void {
    GlobalMouse.init();
    GlobalMouse.dispatcher!.removeEventListener(param1, param2, param3);
  }

  static willTrigger(param1: string): boolean {
    GlobalMouse.init();
    return GlobalMouse.dispatcher!.willTrigger(param1);
  }
}
