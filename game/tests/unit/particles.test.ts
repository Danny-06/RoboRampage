import { describe, expect, it } from 'vitest';
import { Sprite } from '../../src/flash/display/Sprite';
import type { ParticleModel } from '../../src/game/com/miniclip/scrapattack/particles/core/ParticleModel';
import { ParticleController } from '../../src/game/com/miniclip/scrapattack/particles/core/ParticleController';
import type { IParticle } from '../../src/game/com/miniclip/scrapattack/particles/core/IParticle';
import { SpriteParticle } from '../../src/game/com/miniclip/scrapattack/particles/core/SpriteParticle';
import { RicochetEmitter } from '../../src/game/com/miniclip/scrapattack/particles/RicochetEmitter';
import { ShellEjectEmitter } from '../../src/game/com/miniclip/scrapattack/particles/ShellEjectEmitter';

// Phase 6, batch 2: ParticleModel.startLife and life are int fields in the original, so a random life is cut to a
// whole number. A fractional life never reached 0 in ParticleController.update, and the particle was never removed
// (shrapnel, ricochets and shell casings stayed on the display list for the rest of the game).

/** The emitters' protected model factory, for the test. */
interface Factory {
  createModel(): ParticleModel | null;
}

describe('particle lives', () => {
  for (const [name, make] of [
    ['RicochetEmitter', (c: Sprite) => new RicochetEmitter(c)],
    ['ShellEjectEmitter', (c: Sprite) => new ShellEjectEmitter(c)],
  ] as const) {
    it(`${name} gives whole-number lives, and its particles leave the stage`, () => {
      const container = new Sprite();
      const emitter = make(container) as unknown as Factory;
      for (let i = 0; i < 200; i++) {
        const model = emitter.createModel()!;
        expect(Number.isInteger(model.startLife)).toBe(true);
      }
      const model = emitter.createModel()!;
      // The emitters' own views draw into a canvas; the life does not depend on the view.
      const view: IParticle = new SpriteParticle();
      const controller = new ParticleController();
      controller.setModel(model);
      container.addChild(view.getDisplayObject());
      controller.setDisplayObject(view);
      for (let i = 0; i < model.startLife; i++) {
        if (view.getDisplayObject().parent == null) break;
        controller.update();
      }
      expect(view.getDisplayObject().parent).toBeNull();
    });
  }
});
