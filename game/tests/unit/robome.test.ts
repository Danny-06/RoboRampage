import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import { LandRobot } from '../../src/game/com/miniclip/scrapattack/actors/LandRobot';
import type { RoboMe } from '../../src/game/com/miniclip/scrapattack/actors/robome/RoboMe';
import { RoboMeStateMachine } from '../../src/game/com/miniclip/scrapattack/actors/robome/RoboMeStateMachine';
import { ScrapAttackAudio } from '../../src/game/com/miniclip/scrapattack/sound/ScrapAttackAudio';

// Phase 6, batch 9: RoboMe's state machine: running, jumping, ducking and standing, as the original switches them.

function fakeRoboMe() {
  const sounds: string[] = [];
  const moves: Point[] = [];
  let ground = true;
  let position = new Point(10, 5);
  const r = Object.create(LandRobot.prototype) as LandRobot;
  Object.defineProperty(r, 'onGround', { get: () => ground });
  Object.defineProperty(r, 'position', { get: () => position.clone() });
  Object.defineProperty(r, 'setPosition', {
    value: (p: Point) => {
      moves.push(p);
      position = p.clone();
    },
  });
  Object.defineProperty(r, 'world', {
    value: {
      requestSoundEffect: (id: string) => sounds.push(`play ${id}`),
      requestSoundEffectStop: (id: string) => sounds.push(`stop ${id}`),
    },
  });
  const fsm = new RoboMeStateMachine();
  fsm.setOwner(r as unknown as RoboMe);
  return {
    fsm,
    sounds,
    moves,
    pose: () => (fsm.currentState as unknown as { pose: string }).pose,
    setGround: (on: boolean) => (ground = on),
  };
}

describe('RoboMeStateMachine', () => {
  it('plays the landing thud on the first landing only, and the footsteps while running', () => {
    const { fsm, sounds } = fakeRoboMe();
    fsm.changeToJumping();
    fsm.changeToRunning();
    fsm.changeToJumping();
    fsm.changeToRunning();
    expect(sounds).toEqual([
      `play ${ScrapAttackAudio.EXPLOSION_MEDIUM}`,
      `play ${ScrapAttackAudio.ROBO_ME_FOOTSTEPS}`,
      `stop ${ScrapAttackAudio.ROBO_ME_FOOTSTEPS}`,
      `play ${ScrapAttackAudio.ROBO_ME_FOOTSTEPS}`,
    ]);
  });

  it('jumps after more than 8 updates off the ground while running', () => {
    const { fsm, pose, setGround } = fakeRoboMe();
    fsm.changeToRunning();
    setGround(false);
    for (let i = 0; i < 8; i++) fsm.update();
    expect(pose()).toBe('running');
    fsm.update();
    expect(pose()).toBe('jumping');
  });

  it('a short time off the ground does not count: the count starts again on landing', () => {
    const { fsm, pose, setGround } = fakeRoboMe();
    fsm.changeToRunning();
    setGround(false);
    for (let i = 0; i < 8; i++) fsm.update();
    setGround(true);
    fsm.update();
    setGround(false);
    for (let i = 0; i < 8; i++) fsm.update();
    expect(pose()).toBe('running');
  });

  it('lands (runs) on the ground once 3 updates into a jump', () => {
    const { fsm, pose } = fakeRoboMe();
    fsm.changeToJumping();
    fsm.update();
    fsm.update();
    expect(pose()).toBe('jumping');
    fsm.update();
    expect(pose()).toBe('running');
  });

  it('ducks once: down 1.6 on entering, up 0.4 on leaving', () => {
    const { fsm, moves, pose } = fakeRoboMe();
    fsm.changeToDucking();
    fsm.changeToDucking();
    expect(pose()).toBe('ducking');
    expect(moves.map((p) => p.y)).toEqual([6.6]);
    fsm.changeToStanding();
    expect(moves.map((p) => +p.y.toFixed(6))).toEqual([6.6, 6.2]);
    // Standing's pose is "running", as in the original.
    expect(pose()).toBe('running');
  });
});
