// flash.display.LoaderInfo: what the game reads (API census): bytesLoaded, bytesTotal, loader, parameters, and
// the events of a Loader's load (progress, init, complete, ioError) on contentLoaderInfo.
import { EventDispatcher } from '../events/EventDispatcher';
import { ApplicationDomain } from '../system/ApplicationDomain';
import type { DisplayObject } from './DisplayObject';
import type { Loader } from './Loader';

export class LoaderInfo extends EventDispatcher {
  bytesLoaded = 0;
  bytesTotal = 0;
  url: string | null = null;
  content: DisplayObject | null = null;
  readonly applicationDomain = ApplicationDomain.currentDomain;
  /** FlashVars of the page. The port has none (the stage's loaderInfo). */
  readonly parameters: Record<string, string> = {};

  constructor(readonly loader: Loader | null = null) {
    super();
  }
}
