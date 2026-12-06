import { describe, expect, it } from 'vitest';
import type { DisplayObject } from '../../src/flash/display/DisplayObject';
import { Event } from '../../src/flash/events/Event';
import { EventDispatcher } from '../../src/flash/events/EventDispatcher';
import { Point } from '../../src/flash/geom/Point';
import { InputManager } from '../../src/game/InputManager';
import type { Action } from '../../src/game/com/miniclip/box2dgame/actions/Action';
import { FiniteStateMachine } from '../../src/game/com/miniclip/gameutils/statemachine/FiniteStateMachine';
import { State } from '../../src/game/com/miniclip/gameutils/statemachine/State';
import { Transition } from '../../src/game/com/miniclip/gameutils/statemachine/Transition';
import type { ChangeWeapon } from '../../src/game/com/miniclip/scrapattack/actions/ChangeWeapon';
import type { JetPackAction } from '../../src/game/com/miniclip/scrapattack/actions/JetPackAction';
import { Ducking } from '../../src/game/com/miniclip/scrapattack/actors/robome/states/Ducking';
import { RoboMe } from '../../src/game/com/miniclip/scrapattack/actors/robome/RoboMe';
import { HeroController } from '../../src/game/com/miniclip/scrapattack/controllers/HeroController';
import { MouseScrollDispatcher } from '../../src/lib/events/MouseScrollDispatcher';

// Phase 6, batch 17: what the hero's controller asks RoboMe to do for each key, and the state machine's timed
// transition.

const stage = new EventDispatcher();
const view = { stage, mouseX: 300, mouseY: 150 } as unknown as DisplayObject;
InputManager.init(view, 30);
const keys = () => (InputManager as unknown as { _keyStatus: Map<string, boolean> })._keyStatus;
const press = (code: number, down = true) => keys().set('k' + code, down);
const LEFT = 37;
const UP = 38;
const RIGHT = 39;
const DOWN = 40;
const MOUSE = 999;
const NEXT = 69; // E

function hero(onGround = true) {
  const done: string[] = [];
  const r = Object.create(RoboMe.prototype) as RoboMe;
  const state = { ducking: false, onGround, vy: 0, jet: false };
  Object.defineProperty(r, 'currentState', {
    get: (): unknown => (state.ducking ? (Object.create(Ducking.prototype) as Ducking) : null),
  });
  Object.defineProperty(r, 'onGround', { get: () => state.onGround });
  Object.defineProperty(r, 'linearVelocity', { get: () => new Point(0, state.vy) });
  Object.defineProperty(r, 'jetpack', { get: () => ({ activated: state.jet }) });
  Object.defineProperty(r, 'performAction', {
    value: (a: Action) => {
      let s = a.id!;
      if (s === 'walk') s += a.orientation;
      if (s === 'jetpack') s += (a as JetPackAction).activated ? ' on' : ' off';
      if (s === 'change_weapon') s += (a as ChangeWeapon).offset;
      if (s === 'aim' || s === 'shoot')
        s += ` ${(a as unknown as { target: Point }).target.x},${(a as unknown as { target: Point }).target.y}`;
      done.push(s);
    },
  });
  const c = new HeroController();
  c.setCharacter(r);
  const step = () => {
    done.length = 0;
    c.step(1);
    return done.filter((s) => !s.startsWith('aim'));
  };
  return { c, done, state, step };
}

describe('HeroController', () => {
  it('on the ground: a jump once per press of up; stand, or walk while only one of left and right is held', () => {
    keys().clear();
    const { step } = hero();
    expect(step()).toEqual(['jetpack off', 'stand']);
    press(UP);
    expect(step()).toEqual(['jetpack off', 'jump']);
    expect(step()).toEqual(['jetpack off', 'stand']); // still held: no second jump
    press(UP, false);
    press(LEFT);
    expect(step()).toEqual(['jetpack off', 'walk-1']);
    press(RIGHT);
    expect(step()).toEqual(['jetpack off', 'stand']); // both held
    press(LEFT, false);
    expect(step()).toEqual(['jetpack off', 'walk1']);
  });

  it('down ducks, releasing it stands; a ducking hero does not walk', () => {
    keys().clear();
    const { state, step } = hero();
    press(DOWN);
    expect(step()).toEqual(['jetpack off', 'duck']);
    state.ducking = true;
    press(RIGHT);
    expect(step()).toEqual(['jetpack off']); // ducking: no walk, no second duck
    press(DOWN, false);
    expect(step()).toEqual(['jetpack off', 'stand']);
  });

  it('in the air, up fires the jetpack only while falling or once it is already on', () => {
    keys().clear();
    const { state, step } = hero(false);
    press(UP);
    state.vy = -3; // rising from the jump
    expect(step()).toEqual(['jetpack off', 'stand']);
    state.vy = 1; // falling
    expect(step()).toEqual(['jetpack on', 'stand']);
    state.vy = -3;
    state.jet = true; // already burning
    expect(step()).toEqual(['jetpack on', 'stand']);
  });

  it('aims at the mouse in metres, shoots while the button is down, and says when it is released', () => {
    keys().clear();
    const { c, done } = hero();
    c.step(1);
    expect(done).toContain('aim 10,5'); // (300, 150) px at 30 px a metre
    press(MOUSE);
    c.step(1);
    expect(done.filter((s) => s.startsWith('shoot'))).toEqual(['shoot 10,5']);
    press(MOUSE, false);
    done.length = 0;
    c.step(1);
    expect(done.slice(-2)).toEqual(['stopshooting', 'aim 10,5']);
  });

  it('changes weapon once per press of the key, and by one step per turn of the wheel', () => {
    keys().clear();
    const { step } = hero();
    press(NEXT);
    expect(step()).toContain('change_weapon1');
    expect(step()).not.toContain('change_weapon1');
    press(NEXT, false);
    const scroll = (InputManager as unknown as { _scrollDispatcher: MouseScrollDispatcher })
      ._scrollDispatcher;
    scroll.dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_DOWN));
    expect(step()).toContain('change_weapon-1');
    expect(step().some((s) => s.startsWith('change_weapon'))).toBe(false);
  });
});

describe('Transition', () => {
  it('goes on to its next state once its duration has passed', () => {
    const fsm = new FiniteStateMachine();
    const t = new Transition(3);
    const next = new State();
    t.nextState = next;
    fsm.changeState(t);
    fsm.update(1);
    fsm.update(1);
    expect(fsm.currentState).toBe(t);
    fsm.update(1);
    expect(fsm.currentState).toBe(next);
    fsm.gotoPreviousState();
    expect([fsm.currentState, t.elapsed]).toEqual([t, 0]); // entering again starts the count again
  });

  it('a negative duration never ends', () => {
    const fsm = new FiniteStateMachine();
    const t = new Transition(-1);
    t.nextState = new State();
    fsm.changeState(t);
    for (let i = 0; i < 100; i++) fsm.update(1);
    expect(fsm.currentState).toBe(t);
  });
});
