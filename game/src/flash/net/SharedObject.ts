// flash.net.SharedObject, local only: getLocal, data, flush, clear (API census), kept in localStorage.
//
// One localStorage key per name and path, so "RoboRampage" and "roboRampage" stay apart (Flash Player 30 on
// Windows keeps them in one file; their fields do not overlap: docs/data-formats.md section 2). Flash writes a
// shared object when it is flushed and when the player closes; here at flush() and when the page is hidden or
// closed. The data is stored as JSON, not AMF: numbers, strings, booleans, arrays and plain objects survive;
// NaN and Infinity become null, and class instances become plain objects (the game stores none).
import { EventDispatcher } from '../events/EventDispatcher';
import { reportError } from '../../runtime/errors';

const PREFIX = 'flash-so:';
const open = new Map<string, SharedObject>();
let hooked = false;

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // storage blocked by the browser
  }
}

/** Writes every shared object that is open (page hidden or closed, as Flash writes them when it closes). */
export function flushAllSharedObjects(): void {
  for (const so of open.values()) so.flush();
}

export class SharedObject extends EventDispatcher {
  /** The stored values. Changed directly by the game, written by flush(). */
  readonly data: Record<string, unknown>;
  private readonly _key: string;

  private constructor(key: string, data: Record<string, unknown>) {
    super();
    this._key = key;
    this.data = data;
  }

  /** The shared object of this name and path: the same object every time it is asked for. */
  static getLocal(name: string, localPath: string | null = null, _secure = false): SharedObject {
    const key = `${PREFIX}${localPath ?? ''}:${name}`;
    let so = open.get(key);
    if (so) return so;
    let data: Record<string, unknown> = {};
    const raw = storage()?.getItem(key);
    if (raw) {
      try {
        const v: unknown = JSON.parse(raw);
        if (v && typeof v === 'object' && !Array.isArray(v)) data = v as Record<string, unknown>;
      } catch (e) {
        reportError(e, `SharedObject ${name}: stored data unreadable, starting empty`);
      }
    }
    so = new SharedObject(key, data);
    open.set(key, so);
    if (!hooked && typeof window !== 'undefined') {
      hooked = true;
      window.addEventListener('pagehide', flushAllSharedObjects);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushAllSharedObjects();
      });
    }
    return so;
  }

  /** Writes the data now. Returns "flushed", as Flash does when the write succeeds. */
  flush(_minDiskSpace = 0): string {
    const s = storage();
    if (!s) return 'flushed'; // nowhere to write; the data stays for this session
    try {
      s.setItem(this._key, JSON.stringify(this.data));
    } catch (e) {
      reportError(e, 'SharedObject.flush');
    }
    return 'flushed';
  }

  /** Deletes every value, here and in storage. */
  clear(): void {
    for (const k of Object.keys(this.data)) delete this.data[k];
    storage()?.removeItem(this._key);
  }

  get size(): number {
    return JSON.stringify(this.data).length;
  }

  /** Tests only: forget the open objects, as a new page would. */
  static _resetForTests(): void {
    open.clear();
  }
}
