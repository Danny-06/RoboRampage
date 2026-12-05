// The cheats, applied to the game in progress after every frame (the test level's switches and the game page's
// cheat menu, docs/deviations.md DV8). Each one acts through one object, so switching it off undoes it:
// - god mode replaces `takeDamage` on RoboMe with one that takes nothing (an own property, deleted when off);
// - endless ammunition refills the weapon level in use;
// - the infinite jetpack calls the jetpack's own `topUp`, which the game calls on every jump.
// Fill health and max weapons act once, when pressed.
import { TextMessage } from '../game/com/miniclip/box2dgame/events/TextMessage';
import { GlobalSettings } from '../game/com/miniclip/scrapattack/GlobalSettings';
import type { CheatSwitches } from './settings';
import { gunInternals, type GameWrapperInternals } from './game';

/** The highest weapon level (UpgradeableGun: levels 0, not picked up, to 4). */
const TOP_LEVEL = 4;

export function applyCheats(g: GameWrapperInternals, c: CheatSwitches): void {
  const robo = g._robome as (object & { takeDamage?: unknown; health: number }) | null;
  if (!robo) return;
  if (c.godMode) {
    if (!Object.prototype.hasOwnProperty.call(robo, 'takeDamage')) robo.takeDamage = () => robo.health;
  } else if (Object.prototype.hasOwnProperty.call(robo, 'takeDamage')) {
    delete robo.takeDamage;
  }
  const r = g._robome;
  if (!r) return;
  if (c.endlessAmmo) {
    for (const gun of r.inventory) {
      const i = gunInternals(gun);
      const max = i._maxAmmunitionByLevel[i._upgradeLevel];
      if (max > 0) i._ammunitionByLevel[i._upgradeLevel] = max;
    }
  }
  if (c.infiniteJetpack) r.jetpack?.topUp();
}

/** RoboMe's energy back to full, as a health pack's full amount gives it (GlobalSettings.roboMeDefaultHealth). */
export function fillHealth(g: GameWrapperInternals): void {
  const r = g._robome;
  if (r) r.health = GlobalSettings.roboMeDefaultHealth;
}

/**
 * Every weapon to the top level, one level at a time through the gun's own `upgradeToLevel`, so each level's
 * ammunition is added as an upgrade adds it. RoboMe.upgradeWeapon would show a message and play a voice for every
 * step; one message is shown instead, through the game's message queue.
 */
export function maxWeapons(g: GameWrapperInternals): void {
  const r = g._robome;
  if (!r) return;
  for (const gun of r.inventory) {
    for (let level = gun.upgradeLevel + 1; level <= TOP_LEVEL; level++) gun.upgradeToLevel(level);
  }
  g._world?.requestMessage(new TextMessage(2, 'Max weapons', ''));
}
