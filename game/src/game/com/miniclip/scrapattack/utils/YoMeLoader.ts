// com.miniclip.scrapattack.utils.YoMeLoader
//
// The player's YoMe avatar comes from the portal's avatar service, which the port does not have (PLAN 4.7: the
// bundled default avatar instead). Main makes a YoMeLoader only when Capabilities.playerType is not "StandAlone",
// and the port always runs the standalone path, so none is ever made. `load` is a stub that says so, and the
// avatar handlers (which need the portal's YoMe display object) are left out; `bitmap` and `smallYoMe` stay null,
// as they are until an avatar has loaded in the original.
import type { Bitmap } from '../../../../../flash/display/Bitmap';
import type { Stage } from '../../../../../flash/display/Stage';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { stub } from '../../../../../runtime/stub';

export class YoMeLoader extends EventDispatcher {
  private _stage: Stage | null;

  private _bitmap: Bitmap | null = null;

  private _smallBitmap: Bitmap | null = null;

  constructor(param1: Stage | null) {
    super();
    this._stage = param1;
  }

  load(_param1: number): void {
    this._bitmap = null;
    stub('YoMeLoader.load');
  }

  get bitmap(): Bitmap | null {
    return this._bitmap;
  }

  get smallYoMe(): Bitmap | null {
    return this._smallBitmap;
  }
}
