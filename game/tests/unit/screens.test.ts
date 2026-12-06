import { describe, expect, it, vi } from 'vitest';
import { implement } from '../../src/flash/as3';
import type { SimpleButton } from '../../src/flash/display/SimpleButton';
import { Sprite } from '../../src/flash/display/Sprite';
import { Event } from '../../src/flash/events/Event';
import { MouseEvent } from '../../src/flash/events/MouseEvent';
import { CutScene } from '../../src/game/com/miniclip/gameutils/gamemenus/CutScene';
import { GameScreen } from '../../src/game/com/miniclip/gameutils/gamemenus/GameScreen';
import { IGameScreen } from '../../src/game/com/miniclip/gameutils/gamemenus/IGameScreen';
import { MainMenu } from '../../src/game/com/miniclip/gameutils/gamemenus/MainMenu';
import { ScreenContainer } from '../../src/game/com/miniclip/gameutils/gamemenus/ScreenContainer';

// Phase 6, batch 14: the menu framework: switching screens, starting a level, the game screen's cut scene and the
// generic main menu's buttons. The container is never put on a stage, so the game manager is not started.

class Container extends ScreenContainer {
  add(id: string, s: unknown): void {
    this.addScreen(id, s as never);
  }
  top(t: Sprite): void {
    (this as unknown as { _topLayer: Sprite })._topLayer = t;
    this.addChild(t);
  }
}

class TestScreen extends Sprite {
  log: string[] = [];
  constructor(readonly id: string) {
    super();
  }
  show(): void {
    this.log.push('show');
  }
  hide(): void {
    this.log.push('hide');
  }
}

class TestGameScreen extends TestScreen {
  levels: number[] = [];
  totalScore = 1234;
  currentLevel = 0;
  startLevel(l: number): void {
    this.levels.push(l);
  }
}
implement(TestGameScreen, IGameScreen);

describe('ScreenContainer', () => {
  it('shows one screen at a time: the old one is hidden and taken off, the new one added and shown', () => {
    const c = new Container();
    const a = new TestScreen('a');
    const b = new TestScreen('b');
    c.add('A', a);
    c.add('B', b);
    c.showScreen('A');
    c.showScreen('B');
    expect([a.log, b.log]).toEqual([['show', 'hide'], ['show']]);
    expect([c.contains(a), c.contains(b)]).toEqual([false, true]);
    expect(() => c.showScreen('Nowhere')).toThrow("ERROR! Screen with id: 'Nowhere' was not found.");
  });

  it('keeps its top layer above every screen it adds', () => {
    const c = new Container();
    const top = new Sprite();
    c.top(top);
    const a = new TestScreen('a');
    const b = new TestScreen('b');
    c.add('A', a);
    c.add('B', b);
    c.showScreen('A');
    expect(c.getChildIndex(top)).toBe(c.numChildren - 1);
    c.showScreen('B');
    expect(c.getChildIndex(top)).toBe(c.numChildren - 1);
  });

  it('starts a level on the game screen, as a whole number; its score is the game screen’s, or 0 without one', () => {
    const c = new Container();
    expect(c.totalScore).toBe(0);
    const g = new TestGameScreen('game');
    c.add('GameScreen', g);
    c.startGame();
    c.startLevel(2.8);
    expect(g.levels).toEqual([0, 2]);
    expect(c.totalScore).toBe(1234);
  });
});

describe('GameScreen', () => {
  class Game extends GameScreen {
    started = 0;
    protected override startGame(): void {
      this.started++;
    }
    get gfx(): Sprite | null {
      return this._gfx;
    }
  }

  it('without a cut scene, starts the game at once', () => {
    const g = new Game(new Container());
    g.startLevel(0);
    expect(g.started).toBe(1);
    expect(g.contains(g.gfx)).toBe(true); // the loading screen stays until the subclass takes it off
  });

  it('with a cut scene, hides the loading screen and starts the game when the scene ends or is skipped', () => {
    const g = new Game(new Container());
    const scene = new CutScene();
    g.cutScene = scene;
    expect(g.useCutScenes).toBe(true);
    g.startLevel(1);
    expect([g.started, g.contains(g.gfx), g.contains(scene)]).toEqual([0, false, true]);
    scene.dispatchEvent(new Event(CutScene.FINISHED));
    expect([g.started, g.contains(scene)]).toEqual([1, false]);
    g.startLevel(2);
    scene.dispatchEvent(new Event(CutScene.SKIPPED));
    expect(g.started).toBe(2);
  });

  it('a level below 0 plays no cut scene and starts nothing', () => {
    const g = new Game(new Container());
    g.cutScene = new CutScene();
    g.startLevel(-1);
    expect(g.started).toBe(0);
  });
});

describe('MainMenu (the generic menu)', () => {
  function click(menu: MainMenu, name: string): void {
    const gfx = (menu as unknown as { _gfx: Sprite })._gfx;
    (gfx.getChildByName(name) as SimpleButton).dispatchEvent(new MouseEvent(MouseEvent.CLICK));
  }

  it('routes its buttons to the container', () => {
    const c = new Container();
    const start = vi.spyOn(c, 'startGame').mockImplementation(() => {});
    const cont = vi.spyOn(c, 'continueGame').mockImplementation(() => {});
    const go = vi.spyOn(c, 'goToScreen').mockImplementation(() => {});
    const hs = vi.spyOn(c, 'showHighscores').mockImplementation(() => {});
    const menu = new MainMenu(c);
    for (const b of [
      'btnPlay',
      'btnRestart',
      'btnContinue',
      'btnSelectLevel',
      'btnInstructions',
      'btnHighscores',
    ])
      click(menu, b);
    expect(start).toHaveBeenCalledTimes(2);
    expect(cont).toHaveBeenCalledTimes(1);
    expect(go.mock.calls).toEqual([['LevelSelector'], ['Instructions']]);
    expect(hs).toHaveBeenCalledTimes(1);
  });
});
