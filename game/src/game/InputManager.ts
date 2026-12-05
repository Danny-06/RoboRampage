// InputManager (top-level package)
//
// The handlers are static arrow functions, so they can be passed as listeners (docs/port-conventions.md,
// "Functions and casts"). _keyStatus, an Object used as a string-keyed map, is a Map (same note, "Collections").
import type { DisplayObject } from '../flash/display/DisplayObject';
import { Event } from '../flash/events/Event';
import { KeyboardEvent } from '../flash/events/KeyboardEvent';
import { MouseEvent } from '../flash/events/MouseEvent';
import { Point } from '../flash/geom/Point';
import { MouseScrollDispatcher } from '../lib/events/MouseScrollDispatcher';

export class InputManager {
  private static _keyStatus: Map<string, unknown> | null = null;

  private static _dspObj: DisplayObject | null = null;

  static renderScale = NaN;

  private static _scrollDispatcher: MouseScrollDispatcher | null = null;

  private static _inited = false;

  static readonly MOUSE_LEFT = 999;

  static init(param1: DisplayObject, param2 = 1): void {
    InputManager._keyStatus = new Map();
    InputManager.renderScale = param2;
    InputManager._dspObj = param1;
    const stage = InputManager._dspObj.stage!;
    stage.addEventListener(KeyboardEvent.KEY_DOWN, InputManager.handleKeyDown);
    stage.addEventListener(KeyboardEvent.KEY_UP, InputManager.handleKeyUp);
    stage.addEventListener(MouseEvent.MOUSE_DOWN, InputManager.handleMouseDown);
    stage.addEventListener(MouseEvent.MOUSE_UP, InputManager.handleMouseUp);
    stage.addEventListener(Event.DEACTIVATE, InputManager.handleDeactivate);
    InputManager._scrollDispatcher = new MouseScrollDispatcher(param1.stage!, 100, 1000, false, 200);
    InputManager._scrollDispatcher.addEventListener(
      MouseScrollDispatcher.SCROLL_UP,
      InputManager.handleMouseWheelUp,
    );
    InputManager._scrollDispatcher.addEventListener(
      MouseScrollDispatcher.SCROLL_DOWN,
      InputManager.handleMouseWheelDown,
    );
    InputManager._inited = true;
  }

  static disable(): void {
    InputManager._dspObj = null;
  }

  static isDown(param1: number): boolean {
    return InputManager.getBoolean('k' + String(param1));
  }

  static isMouseDown(): boolean {
    return InputManager.getBoolean('k' + String(InputManager.MOUSE_LEFT));
  }

  static getMousePosition(): Point {
    if (!InputManager._dspObj) {
      return new Point();
    }
    return new Point(InputManager._dspObj.mouseX, InputManager._dspObj.mouseY);
  }

  static getMouseWheelDelta(): number {
    const _loc1_ = InputManager.getNumber('wheel');
    InputManager._keyStatus!.set('wheel', 0);
    return _loc1_;
  }

  private static getBoolean(param1: string): boolean {
    let _loc2_ = false;
    if (InputManager._keyStatus!.has(param1)) {
      _loc2_ = Boolean(InputManager._keyStatus!.get(param1));
    }
    return Boolean(_loc2_);
  }

  private static getNumber(param1: string): number {
    let _loc2_ = 0;
    if (InputManager._keyStatus!.has(param1)) {
      _loc2_ = Number(InputManager._keyStatus!.get(param1));
    }
    return Number(_loc2_);
  }

  private static handleKeyDown = (param1: KeyboardEvent): void => {
    InputManager._keyStatus!.set('k' + String(param1.keyCode), true);
  };

  private static handleKeyUp = (param1: KeyboardEvent): void => {
    InputManager._keyStatus!.set('k' + String(param1.keyCode), false);
  };

  private static handleMouseUp = (_param1: MouseEvent): void => {
    InputManager._keyStatus!.set('k' + String(InputManager.MOUSE_LEFT), false);
  };

  private static handleMouseDown = (_param1: MouseEvent): void => {
    InputManager._keyStatus!.set('k' + String(InputManager.MOUSE_LEFT), true);
  };

  private static handleMouseWheelUp = (_param1: Event): void => {
    InputManager._keyStatus!.set('wheel', 3);
  };

  private static handleMouseWheelDown = (_param1: Event): void => {
    InputManager._keyStatus!.set('wheel', -3);
  };

  private static handleDeactivate = (_param1: Event): void => {
    InputManager._keyStatus = new Map();
  };
}
