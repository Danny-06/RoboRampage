// flash.events.EventDispatcher, with Flash's listener rules (docs/architecture.md, "Flash's frame sequence"):
//   - higher priority first, equal priority in the order added; adding the same listener again changes nothing;
//   - a listener added during a dispatch does not run in the current phase, one removed still runs;
//   - capture listeners run in the capture phase only, the others at the target and while bubbling;
//   - each listener runs in its own try/catch (trap 13): an error is reported and the next listener runs.
// enterFrame, activate and deactivate are broadcast: they go to every object with a listener for them.
import { AS3Object } from '../as3';
import { reportError } from '../../runtime/errors';
import { Event, EventPhase } from './Event';

/**
 * A listener. Flash takes any function, and game handlers declare the event class they expect (`MouseEvent`,
 * `TimerEvent`): the parameter is bivariant (a method signature), so such a handler is accepted.
 */
export type Listener = { bivarianceHack(event: Event): void }['bivarianceHack'];

interface Entry {
  fn: Listener;
  priority: number;
}

const BROADCAST = new Set<string>([Event.ENTER_FRAME, Event.ACTIVATE, Event.DEACTIVATE]);
/** Objects with a listener for each broadcast type, in the order they first registered one. */
const broadcastTargets = new Map<string, Set<EventDispatcher>>();

/** Sends a broadcast event (enterFrame, activate, deactivate) to every object listening for it. */
export function broadcast(type: string): void {
  const targets = broadcastTargets.get(type);
  if (!targets || targets.size === 0) return;
  for (const t of [...targets]) t.dispatchEvent(new Event(type));
}

/** Number of objects listening for a broadcast type. Tests and the development overlay. */
export function broadcastListenerCount(type: string): number {
  return broadcastTargets.get(type)?.size ?? 0;
}

export class EventDispatcher extends AS3Object {
  private _listeners: Map<string, Entry[]> | null = null;

  constructor() {
    super();
  }

  addEventListener(
    type: string,
    listener: Listener,
    useCapture = false,
    priority = 0,
    _useWeakReference = false,
  ): void {
    const map = (this._listeners ??= new Map<string, Entry[]>());
    const key = useCapture ? `${type}\u0000capture` : type;
    const list = map.get(key) ?? [];
    if (list.some((e) => e.fn === listener)) return;
    // Copy on write: a dispatch in progress keeps its snapshot.
    const next = list.slice();
    let at = next.length;
    while (at > 0 && next[at - 1].priority < priority) at--;
    next.splice(at, 0, { fn: listener, priority });
    map.set(key, next);
    if (!useCapture && BROADCAST.has(type)) {
      let set = broadcastTargets.get(type);
      if (!set) broadcastTargets.set(type, (set = new Set()));
      set.add(this);
    }
  }

  removeEventListener(type: string, listener: Listener, useCapture = false): void {
    const map = this._listeners;
    if (!map) return;
    const key = useCapture ? `${type}\u0000capture` : type;
    const list = map.get(key);
    if (!list) return;
    const i = list.findIndex((e) => e.fn === listener);
    if (i < 0) return;
    // The entry object stays valid for a dispatch in progress ("still triggered by the current actions").
    const next = list.slice();
    next.splice(i, 1);
    if (next.length) map.set(key, next);
    else map.delete(key);
    if (!useCapture && BROADCAST.has(type) && !map.has(type)) broadcastTargets.get(type)?.delete(this);
  }

  hasEventListener(type: string): boolean {
    const map = this._listeners;
    return !!map && (map.has(type) || map.has(`${type}\u0000capture`));
  }

  willTrigger(type: string): boolean {
    if (this.hasEventListener(type)) return true;
    for (let o = this.eventParent(); o; o = o.eventParent()) if (o.hasEventListener(type)) return true;
    return false;
  }

  /**
   * The object an event goes to next while bubbling: the display parent for display objects, null otherwise.
   * @internal
   */
  eventParent(): EventDispatcher | null {
    return null;
  }

  dispatchEvent(event: Event): boolean {
    // Flash clones an event that is dispatched a second time.
    const e = event._target !== null ? event.clone() : event;
    e._target = this;
    if (BROADCAST.has(e.type)) {
      this.invoke(e, false, EventPhase.AT_TARGET);
      return !e.isDefaultPrevented();
    }
    const path: EventDispatcher[] = [];
    for (let p = this.eventParent(); p; p = p.eventParent()) path.push(p);
    for (let i = path.length - 1; i >= 0 && !e._stopped; i--)
      path[i].invoke(e, true, EventPhase.CAPTURING_PHASE);
    if (!e._stopped) this.invoke(e, false, EventPhase.AT_TARGET);
    if (e.bubbles)
      for (let i = 0; i < path.length && !e._stopped; i++)
        path[i].invoke(e, false, EventPhase.BUBBLING_PHASE);
    e._currentTarget = null;
    e._phase = 0;
    return !e.isDefaultPrevented();
  }

  private invoke(e: Event, capture: boolean, phase: number): void {
    const list = this._listeners?.get(capture ? `${e.type}\u0000capture` : e.type);
    if (!list) return;
    e._currentTarget = this;
    e._phase = phase;
    for (const entry of list) {
      if (e._stoppedNow) break;
      try {
        entry.fn(e);
      } catch (err) {
        reportError(err, `${e.type} listener`);
      }
    }
  }
}
