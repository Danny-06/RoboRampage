// flash.display.Loader for the game's SWFs (AssetLoader, CutScene): load(URLRequest) loads the assets the
// pipeline made from that SWF (runtime/assets.ts) and registers its symbols' classes; `content` is the SWF's root
// timeline as a MovieClip, added as the loader's child.
//
// Events, on contentLoaderInfo, at the start of the tick after the files arrived (runtime/later.ts): progress,
// init, complete; or ioError. The browser does not tell how far a load of several files has got, so there is
// one progress event at the end, with bytesLoaded = bytesTotal = 1 (assumed to be enough: the game only adds up
// the fractions for its loading bar).
import { Event } from '../events/Event';
import { IOErrorEvent } from '../events/IOErrorEvent';
import { ProgressEvent } from '../events/ProgressEvent';
import type { URLRequest } from '../net/URLRequest';
import { loadSwf, rootSprite } from '../../runtime/assets';
import { queueForTick } from '../../runtime/later';
import { stub } from '../../runtime/stub';
import type { DisplayObject } from './DisplayObject';
import { DisplayObjectContainer } from './DisplayObjectContainer';
import { MovieClip } from './MovieClip';
import { LoaderInfo } from './LoaderInfo';

export class Loader extends DisplayObjectContainer {
  readonly contentLoaderInfo: LoaderInfo = new LoaderInfo(this);

  get content(): DisplayObject | null {
    return this.contentLoaderInfo.content;
  }

  load(request: URLRequest, _context: unknown = null): void {
    const url = request.url ?? '';
    const info = this.contentLoaderInfo;
    info.url = url;
    loadSwf(url)
      .then((lib) => {
        queueForTick(() => {
          const root = rootSprite(lib);
          let content: MovieClip | null = null;
          if (root !== null) {
            content = new MovieClip();
            content._attachTimeline(lib, lib.spriteDef(root));
          }
          info.bytesLoaded = info.bytesTotal = 1;
          info.dispatchEvent(new ProgressEvent(ProgressEvent.PROGRESS, false, false, 1, 1));
          if (content) {
            info.content = content;
            this.addChild(content);
          }
          info.dispatchEvent(new Event(Event.INIT));
          info.dispatchEvent(new Event(Event.COMPLETE));
        }, 'Loader complete');
      })
      .catch((e: unknown) => {
        queueForTick(() => {
          info.dispatchEvent(
            new IOErrorEvent(
              IOErrorEvent.IO_ERROR,
              false,
              false,
              `Error #2035: URL Not Found. URL: ${url} (${String(e)})`,
            ),
          );
        }, 'Loader ioError');
      });
  }

  unload(): void {
    stub('Loader.unload');
  }
}
