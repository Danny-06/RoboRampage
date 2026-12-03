import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Event, EventPhase } from '../../../src/flash/events/Event';
import {
  EventDispatcher,
  broadcast,
  broadcastListenerCount,
} from '../../../src/flash/events/EventDispatcher';
import { MouseEvent } from '../../../src/flash/events/MouseEvent';
import { clearReportedErrors, onReportedError, reportedErrors } from '../../../src/runtime/errors';

/** A dispatcher with a parent, standing in for a display object. */
class Node extends EventDispatcher {
  constructor(
    readonly label: string,
    readonly up: Node | null = null,
  ) {
    super();
  }
  override eventParent(): EventDispatcher | null {
    return this.up;
  }
}

beforeEach(() => clearReportedErrors());
afterEach(() => onReportedError(null));

describe('listener order', () => {
  it('runs higher priority first, then in the order added', () => {
    const d = new EventDispatcher();
    const log: string[] = [];
    d.addEventListener('x', () => log.push('a0'));
    d.addEventListener('x', () => log.push('b5'), false, 5);
    d.addEventListener('x', () => log.push('c0'));
    d.addEventListener('x', () => log.push('d5'), false, 5);
    d.addEventListener('x', () => log.push('e-1'), false, -1);
    d.dispatchEvent(new Event('x'));
    expect(log).toEqual(['b5', 'd5', 'a0', 'c0', 'e-1']);
  });

  it('ignores adding the same listener again, also with another priority', () => {
    const d = new EventDispatcher();
    const log: string[] = [];
    const a = () => log.push('a');
    d.addEventListener('x', a);
    d.addEventListener('x', () => log.push('b'));
    d.addEventListener('x', a, false, 10);
    d.dispatchEvent(new Event('x'));
    expect(log).toEqual(['a', 'b']);
  });

  it('does not run a listener added during the dispatch, but runs one removed during it', () => {
    const d = new EventDispatcher();
    const log: string[] = [];
    const late = () => log.push('late');
    const removed = () => log.push('removed');
    d.addEventListener('x', () => {
      log.push('first');
      d.addEventListener('x', late);
      d.removeEventListener('x', removed);
    });
    d.addEventListener('x', removed);
    d.dispatchEvent(new Event('x'));
    expect(log).toEqual(['first', 'removed']);
    log.length = 0;
    d.dispatchEvent(new Event('x'));
    expect(log).toEqual(['first', 'late']);
  });

  it('removes only the registration with the same capture flag', () => {
    const d = new Node('d');
    const f = () => {};
    d.addEventListener('x', f, true);
    d.addEventListener('x', f, false);
    d.removeEventListener('x', f, true);
    expect(d.hasEventListener('x')).toBe(true);
    d.removeEventListener('x', f);
    expect(d.hasEventListener('x')).toBe(false);
  });
});

describe('phases', () => {
  it('captures from the root down, hits the target, bubbles back up', () => {
    const root = new Node('root');
    const mid = new Node('mid', root);
    const leaf = new Node('leaf', mid);
    const log: string[] = [];
    for (const n of [root, mid, leaf]) {
      n.addEventListener('click', (e) => log.push(`${n.label} capture ${e.eventPhase}`), true);
      n.addEventListener('click', (e) => log.push(`${n.label} ${e.eventPhase}`));
    }
    leaf.dispatchEvent(new MouseEvent('click'));
    expect(log).toEqual([
      `root capture ${EventPhase.CAPTURING_PHASE}`,
      `mid capture ${EventPhase.CAPTURING_PHASE}`,
      `leaf ${EventPhase.AT_TARGET}`,
      `mid ${EventPhase.BUBBLING_PHASE}`,
      `root ${EventPhase.BUBBLING_PHASE}`,
    ]);
  });

  it('does not bubble an event that does not bubble', () => {
    const root = new Node('root');
    const leaf = new Node('leaf', root);
    const log: string[] = [];
    root.addEventListener('x', () => log.push('root'));
    leaf.addEventListener('x', () => log.push('leaf'));
    leaf.dispatchEvent(new Event('x', false));
    expect(log).toEqual(['leaf']);
  });

  it('sets target and currentTarget', () => {
    const root = new Node('root');
    const leaf = new Node('leaf', root);
    let seen: [object | null, object | null] = [null, null];
    root.addEventListener('x', (e) => (seen = [e.target, e.currentTarget]));
    leaf.dispatchEvent(new Event('x', true));
    expect(seen).toEqual([leaf, root]);
  });

  it('stopPropagation finishes the current object; stopImmediatePropagation stops at once', () => {
    const root = new Node('root');
    const leaf = new Node('leaf', root);
    const log: string[] = [];
    leaf.addEventListener('x', (e) => {
      log.push('leaf 1');
      e.stopPropagation();
    });
    leaf.addEventListener('x', () => log.push('leaf 2'));
    root.addEventListener('x', () => log.push('root'));
    leaf.dispatchEvent(new Event('x', true));
    expect(log).toEqual(['leaf 1', 'leaf 2']);

    log.length = 0;
    const leaf2 = new Node('leaf2', root);
    leaf2.addEventListener('x', (e) => {
      log.push('a');
      e.stopImmediatePropagation();
    });
    leaf2.addEventListener('x', () => log.push('b'));
    leaf2.dispatchEvent(new Event('x', true));
    expect(log).toEqual(['a']);
  });

  it('clones an event that is dispatched again', () => {
    const a = new EventDispatcher();
    const b = new EventDispatcher();
    let received: Event | null = null;
    b.addEventListener('x', (e) => (received = e));
    const e = new Event('x');
    a.dispatchEvent(e);
    b.dispatchEvent(e);
    expect(received).not.toBe(e);
    expect(received!.target).toBe(b);
  });

  it('preventDefault only works on a cancelable event', () => {
    const d = new EventDispatcher();
    d.addEventListener('x', (e) => e.preventDefault());
    expect(d.dispatchEvent(new Event('x', false, true))).toBe(false);
    expect(d.dispatchEvent(new Event('x', false, false))).toBe(true);
  });
});

describe('errors in listeners (trap 13)', () => {
  it('reports the error and runs the next listener', () => {
    const d = new EventDispatcher();
    const log: string[] = [];
    d.addEventListener('x', () => {
      throw new Error('boom');
    });
    d.addEventListener('x', () => log.push('next'));
    const errorSpy = console.error;
    console.error = () => {};
    try {
      d.dispatchEvent(new Event('x'));
    } finally {
      console.error = errorSpy;
    }
    expect(log).toEqual(['next']);
    expect(reportedErrors()).toHaveLength(1);
    expect(reportedErrors()[0].where).toBe('x listener');
  });
});

describe('broadcast events', () => {
  it('reach every listening object in the order they first registered, without a display list', () => {
    const a = new EventDispatcher();
    const b = new EventDispatcher();
    const log: string[] = [];
    const fb = () => log.push('b');
    b.addEventListener(Event.ENTER_FRAME, fb);
    a.addEventListener(Event.ENTER_FRAME, () => log.push('a'));
    broadcast(Event.ENTER_FRAME);
    expect(log).toEqual(['b', 'a']);
    b.removeEventListener(Event.ENTER_FRAME, fb);
    log.length = 0;
    broadcast(Event.ENTER_FRAME);
    expect(log).toEqual(['a']);
  });

  it('stop reaching an object once its last listener is removed', () => {
    const before = broadcastListenerCount(Event.DEACTIVATE);
    const d = new EventDispatcher();
    const f = () => {};
    const g = () => {};
    d.addEventListener(Event.DEACTIVATE, f);
    d.addEventListener(Event.DEACTIVATE, g);
    d.removeEventListener(Event.DEACTIVATE, f);
    expect(broadcastListenerCount(Event.DEACTIVATE)).toBe(before + 1);
    d.removeEventListener(Event.DEACTIVATE, g);
    expect(broadcastListenerCount(Event.DEACTIVATE)).toBe(before);
  });

  it('do not bubble to parents', () => {
    const root = new Node('root');
    const leaf = new Node('leaf', root);
    const log: string[] = [];
    root.addEventListener(Event.ACTIVATE, (e) => log.push(`root got ${(e.target as Node).label}`));
    leaf.addEventListener(Event.ACTIVATE, () => log.push('leaf'));
    broadcast(Event.ACTIVATE);
    expect(log).toEqual(['root got root', 'leaf']);
  });
});
