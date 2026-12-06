import { beforeEach, describe, expect, it } from 'vitest';
import { InputManager } from '../../src/game/InputManager';
import type { DisplayObject } from '../../src/flash/display/DisplayObject';
import { Event } from '../../src/flash/events/Event';
import { EventDispatcher } from '../../src/flash/events/EventDispatcher';
import { KeyboardEvent } from '../../src/flash/events/KeyboardEvent';
import { MouseEvent } from '../../src/flash/events/MouseEvent';
import type { TextMessage } from '../../src/game/com/miniclip/box2dgame/events/TextMessage';
import { GameOverSequence } from '../../src/game/com/miniclip/scrapattack/GameOverSequence';
import type { GameWrapper } from '../../src/game/com/miniclip/scrapattack/GameWrapper';
import { ScrapAttackAudio } from '../../src/game/com/miniclip/scrapattack/sound/ScrapAttackAudio';
import { MouseScrollDispatcher } from '../../src/lib/events/MouseScrollDispatcher';
import { clock } from '../../src/runtime/clock';

// Phase 6, batch 15: the game-over sequence's messages, second by second, and the input manager's keys, mouse and
// wheel.

beforeEach(() => clock.reset());

function seconds(n: number): void {
  for (let i = 0; i < n * 60; i++) clock.advance();
}

function fakeGame(score: number) {
  const log: string[] = [];
  const world = {
    requestMessage: (m: TextMessage) => log.push(`${m.duration}s ${m.title}`),
    requestSoundEffect: (id: string) => log.push(`sound ${id}`),
  };
  const game = { world, playerScore: score } as unknown as GameWrapper;
  return { game, log };
}

describe('GameOverSequence', () => {
  it('plays the theme, says OUT OF ENERGY, then shows the total score with its commas every second', () => {
    const { game, log } = fakeGame(12345.6);
    new GameOverSequence(game, false);
    expect(log).toEqual([`sound ${ScrapAttackAudio.GAME_OVER_THEME}`]);
    seconds(5);
    expect(log.slice(1)).toEqual([
      '2s OUT OF ENERGY',
      `sound ${ScrapAttackAudio.VOICE_OUT_OF_ENERGY}`,
      // second 2: nothing; second 3: the score for 4 s, then again each second for 2 s
      '4s TOTAL SCORE: 12,346',
      '2s TOTAL SCORE: 12,346',
      '2s TOTAL SCORE: 12,346',
    ]);
    seconds(10); // 12 seconds in all, then it stops
    expect(log.filter((l) => l.includes('TOTAL SCORE'))).toHaveLength(10);
  });

  it('a new record is announced at second 3, and the score shown from second 5', () => {
    const { game, log } = fakeGame(980);
    new GameOverSequence(game, true);
    seconds(5);
    expect(log.slice(3)).toEqual([
      '2s NEW HEIGHT RECORD!',
      `sound ${ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD}`,
      '2s TOTAL SCORE: 980',
    ]);
  });

  it('once the game is gone, the score is no longer shown', () => {
    const { game, log } = fakeGame(50);
    new GameOverSequence(game, false);
    seconds(4);
    const n = log.length;
    (game as unknown as { world: null }).world = null;
    seconds(8);
    expect(log).toHaveLength(n);
  });
});

describe('InputManager', () => {
  const stage = new EventDispatcher();
  const view = { stage, mouseX: 120, mouseY: 45 } as unknown as DisplayObject;
  InputManager.init(view, 30);
  const scroll = (InputManager as unknown as { _scrollDispatcher: MouseScrollDispatcher })._scrollDispatcher;

  it('keeps each key down until it is released, and the left mouse button as key 999', () => {
    stage.dispatchEvent(new KeyboardEvent(KeyboardEvent.KEY_DOWN, true, false, 0, 37));
    stage.dispatchEvent(new MouseEvent(MouseEvent.MOUSE_DOWN));
    expect([InputManager.isDown(37), InputManager.isDown(39), InputManager.isMouseDown()]).toEqual([
      true,
      false,
      true,
    ]);
    expect(InputManager.isDown(InputManager.MOUSE_LEFT)).toBe(true);
    stage.dispatchEvent(new KeyboardEvent(KeyboardEvent.KEY_UP, true, false, 0, 37));
    stage.dispatchEvent(new MouseEvent(MouseEvent.MOUSE_UP));
    expect([InputManager.isDown(37), InputManager.isMouseDown()]).toEqual([false, false]);
  });

  it('the wheel gives +3 or -3 once, then 0', () => {
    scroll.dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_UP));
    expect([InputManager.getMouseWheelDelta(), InputManager.getMouseWheelDelta()]).toEqual([3, 0]);
    scroll.dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_DOWN));
    expect(InputManager.getMouseWheelDelta()).toBe(-3);
  });

  it('forgets every key when the player leaves the window', () => {
    stage.dispatchEvent(new KeyboardEvent(KeyboardEvent.KEY_DOWN, true, false, 0, 38));
    stage.dispatchEvent(new Event(Event.DEACTIVATE));
    expect(InputManager.isDown(38)).toBe(false);
  });

  it('reads the mouse from its display object, and gives (0, 0) once disabled', () => {
    expect([InputManager.getMousePosition().x, InputManager.getMousePosition().y]).toEqual([120, 45]);
    InputManager.disable();
    expect([InputManager.getMousePosition().x, InputManager.getMousePosition().y]).toEqual([0, 0]);
  });
});
