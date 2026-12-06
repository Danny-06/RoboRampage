import { describe, expect, it } from 'vitest';
import type { CharacterActor } from '../../src/game/com/miniclip/box2dgame/actors/CharacterActor';
import { MovieClip } from '../../src/flash/display/MovieClip';
import { TextField } from '../../src/flash/text/TextField';
import { UpgradeableGun } from '../../src/game/com/miniclip/scrapattack/gadgets/UpgradeableGun';
import { HealthBar } from '../../src/game/com/miniclip/scrapattack/hud/HealthBar';
import { HUD } from '../../src/game/com/miniclip/scrapattack/hud/HUD';
import { PowerBar } from '../../src/game/com/miniclip/scrapattack/hud/PowerBar';

// Phase 6, batch 13: the HUD's energy and weapon bars. The library clips are stood in for by clips that record the
// frames they are sent to (a 100-frame bar: frame n shows n % gone).

class Clip extends MovieClip {
  frame = 1;
  gotos: number[] = [];
  override get currentFrame(): number {
    return this.frame;
  }
  override gotoAndStop(f: unknown): void {
    this.gotos.push(f as number);
    this.frame = Math.max(1, f as number); // Flash clamps frame 0 and below to the first
  }
}

function named<T extends { name: string }>(o: T, name: string): T {
  o.name = name;
  return o;
}

/** A bar as the library has it: `main` with its two labels (and, for weapons, the ∞ sign and the background). */
function barAsset(weapon: boolean): { asset: Clip; main: Clip; levels: Clip[] } {
  const asset = new Clip();
  const main = named(new Clip(), 'main');
  main.addChild(named(new TextField(), 'txt_top'));
  main.addChild(named(new TextField(), 'txt_bottom'));
  const levels: Clip[] = [];
  if (weapon) {
    main.addChild(named(new Clip(), 'mc_infinity'));
    main.addChild(named(new Clip(), 'mc_bg'));
    for (let i = 1; i <= 4; i++) {
      const l = named(new Clip(), 'level' + i);
      l.addChild(named(new Clip(), 'mc_bg'));
      l.addChild(named(new Clip(), 'mc_infinity'));
      l.addChild(named(new TextField(), 'txt_top'));
      asset.addChild(l);
      levels.push(l);
    }
  }
  asset.addChild(main);
  return { asset, main, levels };
}

function text(c: Clip, name: string): string {
  return (c.getChildByName(name) as TextField).text;
}

describe('HealthBar', () => {
  it('shows the energy lost as a frame (rounded to a whole percent) and labels the bar ENERGY', () => {
    const { asset, main } = barAsset(false);
    const bar = new HealthBar(asset);
    expect(text(main, 'txt_top')).toBe('ENERGY');
    expect(text(main, 'txt_bottom')).toBe('ENERGY');
    const frameFor = (health: number): number => {
      bar.update(health);
      return main.gotos[main.gotos.length - 1];
    };
    // Full energy (5000) is frame 0, which Flash shows as the first.
    expect([frameFor(2500), frameFor(5000), frameFor(4900), frameFor(0), frameFor(-1)]).toEqual([
      50, 0, 2, 100, 0,
    ]);
  });

  it('an unchanged frame is left alone', () => {
    const { asset, main } = barAsset(false);
    const bar = new HealthBar(asset);
    bar.update(2500);
    bar.update(2500);
    expect(main.gotos).toEqual([50]);
  });
});

describe('PowerBar', () => {
  const owner = {} as CharacterActor;

  it('level 1 shows the name with the endless-ammunition sign; a higher level, the name and level number', () => {
    const gun = new UpgradeableGun(owner);
    gun.upgradeToLevel(1); // a gun starts at level 0; RoboMe's start at 1
    const { asset, main, levels } = barAsset(true);
    const bar = new PowerBar(asset, 'MINIGUN', gun);
    expect(asset.visible).toBe(false);
    expect(text(main, 'txt_top')).toBe('MINIGUN');
    expect(main.getChildByName('mc_infinity')!.visible).toBe(true);
    // The level strips under the bar take their level's colour, with no label or sign.
    expect(levels.map((l) => (l.getChildByName('mc_bg') as Clip).gotos)).toEqual([[1], [2], [3], [4]]);
    expect(levels.every((l) => !l.getChildByName('txt_top')!.visible)).toBe(true);

    (gun as unknown as { _ammunitionByLevel: number[] })._ammunitionByLevel[3] = 40;
    gun.upgradeToLevel(3);
    bar.update(); // the level changed: redrawn for level 3
    expect(asset.gotos[asset.gotos.length - 1]).toBe(20);
    expect(text(main, 'txt_top')).toBe('MINIGUN  3');
    expect(main.getChildByName('mc_infinity')!.visible).toBe(false);
  });

  it('each update shows the ammunition used at the current level, and at each level strip', () => {
    const gun = new UpgradeableGun(owner);
    const ammo = gun as unknown as { _ammunitionByLevel: number[]; _maxAmmunitionByLevel: number[] };
    const { asset, main, levels } = barAsset(true);
    gun.upgradeToLevel(1);
    const bar = new PowerBar(asset, 'BAZOOKA', gun);
    ammo._maxAmmunitionByLevel[2] = 100;
    ammo._ammunitionByLevel[2] = 25;
    gun.upgradeToLevel(2);
    bar.update();
    main.gotos.length = 0;
    bar.update();
    // Level 2 has a quarter of its ammunition left: 75 % used. Level 1 is endless (frame 0); levels 3 and 4 have
    // none of none (0 / 0 is NaN, which an int makes 0): all used, as in the original.
    expect(main.gotos).toEqual([75]);
    expect(levels.map((l) => l.gotos[l.gotos.length - 1])).toEqual([0, 75, 100, 100]);
  });
});

describe('HUD.createTextFormat', () => {
  it('makes a centred f0 format with whole colour and size', () => {
    const f = HUD.createTextFormat(16777215.7, 14.9, -2);
    expect([f.font, f.color, f.size, f.align, f.letterSpacing]).toEqual(['f0', 16777215, 14, 'center', -2]);
  });
});
