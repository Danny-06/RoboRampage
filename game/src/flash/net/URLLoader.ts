// flash.net.URLLoader, text only (LevelLoader reads waves.json with it). The file is fetched from the game's own
// site; complete or ioError is dispatched at the start of the tick after it arrives (runtime/later.ts).
import { Event } from '../events/Event';
import { EventDispatcher } from '../events/EventDispatcher';
import { IOErrorEvent } from '../events/IOErrorEvent';
import { queueForTick } from '../../runtime/later';
import type { URLRequest } from './URLRequest';

export class URLLoader extends EventDispatcher {
  data: unknown = undefined;
  dataFormat = 'text';
  bytesLoaded = 0;
  bytesTotal = 0;

  constructor(request: URLRequest | null = null) {
    super();
    if (request) this.load(request);
  }

  load(request: URLRequest): void {
    const url = request.url;
    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        queueForTick(() => {
          this.data = text;
          this.bytesLoaded = this.bytesTotal = text.length;
          this.dispatchEvent(new Event(Event.COMPLETE));
        }, 'URLLoader complete');
      })
      .catch((e: unknown) => {
        queueForTick(() => {
          this.dispatchEvent(
            new IOErrorEvent(
              IOErrorEvent.IO_ERROR,
              false,
              false,
              `Error #2032: Stream Error. URL: ${url} (${String(e)})`,
            ),
          );
        }, 'URLLoader ioError');
      });
  }

  close(): void {}
}
