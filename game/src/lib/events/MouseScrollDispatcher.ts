// events.MouseScrollDispatcher
//
// setTimeout and Timer callbacks (init, update, setAllowUpdate) and the listeners are arrow fields, so `this` is
// bound as in ActionScript's method closures (docs/port-conventions.md, "Functions and casts").
import { int } from '../../flash/as3';
import type { InteractiveObject } from '../../flash/display/InteractiveObject';
import type { Stage } from '../../flash/display/Stage';
import { Event } from '../../flash/events/Event';
import { EventDispatcher, type Listener } from '../../flash/events/EventDispatcher';
import { MouseEvent } from '../../flash/events/MouseEvent';
import { TimerEvent } from '../../flash/events/TimerEvent';
import { ExternalInterface } from '../../flash/external/ExternalInterface';
import { Capabilities } from '../../flash/system/Capabilities';
import { dateNow, setTimeout } from '../../flash/utils/timing';
import { Timer } from '../../flash/utils/Timer';
import { MacMouseWheelHandler } from '../com/earthbrowser/ebutils/MacMouseWheelHandler';
import { GlobalMouseEvent } from '../ru/etcs/events/GlobalMouseEvent';
import { GlobalMouse } from '../ru/etcs/ui/GlobalMouse';

export class MouseScrollDispatcher extends EventDispatcher {
  static readonly SCROLL_UP = 'scrollup';

  static readonly SCROLL_DOWN = 'scrolldown';

  private readonly defaultRefreshInterval = 100;

  private refreshInterval = NaN;

  private repeatInterval = NaN;

  private gapInterval = NaN;

  private autoRepat = false;

  private scrollStatus = 0;

  private timer: Timer | null = null;

  // Unused in the original.
  private refreshJS_timer: Timer | null = null;

  private repeatTimeCount = 0;

  private gapTimeCount = NaN;

  private hardwareInterval = NaN;

  private hardwereTimeCount = 0;

  private allowUpdate = true;

  private target: InteractiveObject | null;

  // Unused in the original.
  private lastCheck = 0;

  private delta = 0;

  private captureFromBrawser = false;

  // Unused in the original.
  private stage: Stage | null = null;

  constructor(param1: InteractiveObject, param2: number, param3: number, param4 = false, param5 = 0) {
    super();
    this.repeatInterval = param2;
    this.target = param1;
    this.autoRepat = param4;
    this.gapInterval = param3;
    this.hardwareInterval = param5;
    if (this.defaultRefreshInterval <= param2) {
      this.refreshInterval = this.defaultRefreshInterval;
    } else {
      this.refreshInterval = Math.ceil(param2 / 2);
    }
    this.checkEnviroment();
    setTimeout(this.init, 500);
  }

  private checkEnviroment(): void {
    let _loc2_: unknown;
    const _loc1_ = Capabilities.os.substr(0, 3);
    if (_loc1_ == 'Mac') {
      if (ExternalInterface.available) {
        _loc2_ = ExternalInterface.call('function(){var isFF = false; ... return isFF }');
        if (String(_loc2_) == 'true') {
          this.captureFromBrawser = true;
          return;
        }
      }
    }
    this.captureFromBrawser = false;
  }

  clean(): void {
    GlobalMouse.removeEventListener(GlobalMouseEvent.MOUSE_WHEEL, this.globalMouseWheelHandler);
    if (this.target) {
      this.target.removeEventListener(MouseEvent.MOUSE_WHEEL, this._onMouseWheel);
      this.target = null;
    }
    if (this.timer) {
      this.timer.stop();
      this.timer.removeEventListener(TimerEvent.TIMER, this.update);
      this.timer = null;
    }
  }

  private init = (): void => {
    // `= undefined` on a Number field: NaN in ActionScript.
    this.hardwereTimeCount = NaN;
    if (!this.captureFromBrawser) {
      GlobalMouse.addEventListener(GlobalMouseEvent.MOUSE_WHEEL, this.globalMouseWheelHandler);
      this.target!.addEventListener(MouseEvent.MOUSE_WHEEL, this._onMouseWheel);
    } else {
      MacMouseWheelHandler.init(this.target!.stage!);
      this.target!.addEventListener(MouseEvent.MOUSE_WHEEL, this._onMouseWheel);
    }
    this.timer = new Timer(this.refreshInterval, 0);
    this.timer.addEventListener(TimerEvent.TIMER, this.update);
  };

  // Unused in the original (never registered).
  private flashActive(_param1: Event): void {
    this.enableJS();
  }

  // Unused in the original (never registered).
  private flashDeactive(_param1: Event): void {
    this.disableJS();
  }

  private enableJS(): void {
    if (ExternalInterface.available) {
      // DV4: the original's page scripts are not carried over.
      ExternalInterface.call('OnClientShow');
    }
  }

  private disableJS(): void {
    if (ExternalInterface.available) {
      // DV4: the original's page scripts are not carried over.
      ExternalInterface.call('OnClientShow');
    }
  }

  private _checkDeltaStatus(_param1: unknown = null): void {
    let _loc2_ = NaN;
    if (ExternalInterface.available) {
      _loc2_ = parseInt(String(ExternalInterface.call('getDelta')));
      if (_loc2_ > 0) {
        _loc2_ = -1;
      } else if (_loc2_ < 0) {
        _loc2_ = 1;
      } else {
        _loc2_ = 0;
      }
      this.delta = _loc2_;
      this._onMouseWheel(
        new MouseEvent(
          MouseEvent.MOUSE_WHEEL,
          true,
          false,
          0,
          0,
          null,
          false,
          false,
          false,
          false,
          int(this.delta),
        ),
      );
      ExternalInterface.call('clearDelta');
    }
  }

  // Unused in the original.
  private clear_delta(): void {
    this.scrollStatus = 0;
  }

  private update = (_param1: TimerEvent): void => {
    if (this.captureFromBrawser) {
      this._checkDeltaStatus();
    }
    if (this.getTimer(this.repeatTimeCount) >= this.repeatInterval) {
      this.dispatch();
      this.repeatTimeCount = dateNow();
      if (!this.autoRepat) {
        this.timer!.stop();
      }
    }
    if (this.autoRepat) {
      if (this.getTimer(this.gapTimeCount) >= this.gapInterval) {
        this.scrollStatus = 0;
        this.gapTimeCount = dateNow();
      }
    }
  };

  private dispatch(): void {
    if (this.scrollStatus > 0) {
      this.dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_UP));
    } else if (this.scrollStatus < 0) {
      this.dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_DOWN));
    }
  }

  private _onMouseWheel = (param1: MouseEvent): void => {
    if (param1.delta == 0) {
      return;
    }
    if (this.checkhardwereInterval()) {
      if (this.autoRepat) {
        if (this.scrollStatus != param1.delta) {
          this.scrollStatus = int(param1.delta);
          this.dispatch();
          this.gapTimeCount = dateNow();
          if (!this.timer!.running) {
            this.repeatTimeCount = dateNow();
            this.timer!.reset();
            this.timer!.start();
          } else {
            this.gapTimeCount = dateNow();
          }
        } else {
          this.gapTimeCount = dateNow();
        }
      } else if (this.scrollStatus != param1.delta) {
        this.scrollStatus = int(param1.delta);
        this.dispatch();
      } else if (!this.timer!.running) {
        this.timer!.reset();
        this.timer!.start();
      }
    }
  };

  private checkhardwereInterval(): boolean {
    if (this.allowUpdate) {
      this.allowUpdate = false;
      setTimeout(this.setAllowUpdate, this.hardwareInterval);
      return true;
    }
    return false;
  }

  private setAllowUpdate = (): void => {
    this.allowUpdate = true;
  };

  private globalMouseWheelHandler = (_param1: GlobalMouseEvent): void => {};

  private getTimer(param1: number): number {
    return Number(dateNow() - param1);
  }

  override addEventListener(
    param1: string,
    param2: Listener,
    param3 = false,
    param4 = 0,
    param5 = false,
  ): void {
    super.addEventListener(param1, param2, param3, param4, param5);
  }

  override removeEventListener(param1: string, param2: Listener, param3 = false): void {
    super.removeEventListener(param1, param2, param3);
  }
}
