import { beforeEach, describe, expect, it } from 'vitest';
import { Regular } from '../../src/fl/transitions/easing/Regular';
import { DelayedTween } from '../../src/game/com/miniclip/scrapattack/rendering/utils/DelayedTween';
import { clock } from '../../src/runtime/clock';

function ticks(n: number): void {
  for (let i = 0; i < n; i++) clock.advance();
}

beforeEach(() => clock.reset());

describe('DelayedTween (trap 20)', () => {
  it('sets the start value at once and starts playing only after the delay', () => {
    const target = { scaleX: 5 };
    const t = new DelayedTween(target, 'scaleX', Regular.easeIn, 0, 1, 0.1, true, 0.2);
    expect(target.scaleX).toBe(0);
    expect(t.isPlaying).toBe(false);
    ticks(11); // 183 ms
    expect(t.isPlaying).toBe(false);
    ticks(2); // 217 ms
    expect(t.isPlaying).toBe(true);
    t.stop();
    expect(t.isPlaying).toBe(false);
  });

  it('stop() before the delay keeps it from starting', () => {
    const t = new DelayedTween({ scaleX: 1 }, 'scaleX', Regular.easeIn, 0, 1, 0.1, true, 0.1);
    t.stop();
    ticks(20);
    expect(t.isPlaying).toBe(false);
  });
});
