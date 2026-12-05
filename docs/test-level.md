# The test level

A page for trying every part of the game by hand: the game as on the game page, with a debug panel beside it. It
adds nothing to the game itself. The panel acts through the paths the game itself uses, plus a few test switches.

- **Open it:** run `npm run dev` in `game/`, then go to `http://127.0.0.1:5317/test-level.html`. It is also in
  the build (`dist/test-level.html`). The game page's menu links to it (DEBUG LEVEL, `docs/deviations.md` DV7);
  its own menu's NORMAL GAME and the panel's "Normal game" link go back. Games here save no scores (DV8): the
  stage shows "TEST LEVEL · NO SCORES" during a game, and game over shows the table without saving.
- **Files:**
  - `game/test-level.html`: the page.
  - `game/src/test-level.ts`: starts the game through `src/boot.ts`, which the game page uses too.
  - `game/src/extras/game.ts`: the only file that names the private members the panel uses. The game page's
    additions use it too. The shared god mode, ammunition and jetpack switches are in `game/src/extras/cheats.ts`.
  - `game/src/testlevel/panel.ts`: the panel.
  - `game/src/testlevel/physicsView.ts`: the physics view.
- **Smoke tests:** `tests/smoke/extras.spec.ts` checks the links between the pages and that a game here saves no
  score. `tests/smoke/test-level.spec.ts` starts a game from the panel, sets every weapon to level 4,
  spawns one enemy of each kind, destroys them all, and checks that no errors came up. A second test checks the
  focus rule below and the infinite jetpack.

## Keys

The game takes keys and the mouse only while the stage has the focus, as a Flash game in a browser did. A click on
the stage gives it the focus, and that click goes no further (it does not fire). A click anywhere else, or leaving
the window, takes the focus away; keys and a mouse press held at that moment are let go, so RoboMe stops. The stage
has an amber ring while it has the focus, and "Click the stage to play" under it while it does not. This is an
option of the input layer (`requireFocus`, `runtime/input.ts`) that only the test level turns on; the game page
takes input as before.

A button, switch or list in the panel, used while you are playing, gives the focus back to the stage, so play goes
on (ticking god mode does not stop RoboMe). Used when the stage did not have the focus, it lets the focus go, so
the arrow keys and Space do not stay on it. The text and number fields keep the focus while you type.

The frame-rate line and the volume control sit in a bar above the panel, not over the stage as on the game page.

## The look

The panel's look is all in the `<style>` of `game/test-level.html`; `panel.ts` only gives elements classes. A
sticky header shows the state with a light: blue on the menus, green in game, amber when paused, grey when
frozen. Checkboxes are drawn as switches, the speed in use is highlighted, buttons that end or destroy something
are red, and the main actions (Start game, Spawn) are amber. The RoboMe section has an energy bar, and each
weapon has four pips for its level, with the weapon in hand named in amber.

## The panel

| Section             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game                | **Start game** works from the main menu, as the menu's PLAY does; you can click it once the menu shows. **Waves off** (on at first): no waves come, so you spawn what you want. Wave 1 is what starts the game music (a sound item in `waves.json`), so with waves off the panel asks for that music itself when a game starts; otherwise the title music would go on. **God mode** (on at first): RoboMe takes no damage. **Pause / resume** is the game's own pause. **Freeze** stops the game loop; **Step 1 frame** runs one tick and draws it. **Speed** runs the loop from 0.25× to 4×. **Game over** turns god mode off and destroys RoboMe, so the game ends as it does in play. **High-score table** and **Save-score box** show the boxes (DV6) without ending the game. |
| Waves               | Shows the wave number and the enemies counted for it. **Next wave** goes on to the next wave; with waves off, only the number changes. **Destroy all enemies** gives every enemy robot enough damage to break it, so it leaves debris and explosions. **Remove debris** removes the debris.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| RoboMe              | Shows energy, height and jetpack fuel. **Full energy**. **Endless ammunition** refills the weapon level in use after every frame. **Infinite jetpack** tops the fuel up after every frame, with the jetpack's own `topUp`, which the game calls on every jump. **Free RoboMe** and **keep RoboMe free** (on at first): see below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Weapons             | Shows each weapon's level and ammunition. **Upgrade** works as a pick-up does (the first upgrade gives the weapon). **Select** works as the number key does. **All weapons to level 4**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Spawn enemies       | Spawns InsaneSaw, CrazyGun, Blimp, DroneBopper (with an InsaneSaw or a CrazyGun to carry), Junk (each kind) or Boss (a preset or the weapons ticked), at a level and from a side, up to 20 at a time. It goes through the wave manager, as a wave does. The level is 0 to 5, as the game's waves use (5 in the endless waves; 1 is the default). `waves.json` has a digit per kind, which the game reads twice: as on/off bits, and as levels one digit to the left of each kind's own bit, so its first waves send InsaneSaws and blimps at level 0. The level is the robot's aggressiveness:

- An InsaneSaw walks a little faster, follows and charges from further away, and above 2 shields itself, spins its saw and defends when hit.
- A CrazyGun reloads in 29 − 4 × level frames.
- A Blimp reloads in 28 − 4 × level frames and drops 2 × level bombs a run, so at level 0 it drops none.

For a drone it is the level of the robot it carries ("cargo level"). Junk has none, so the field hides. For the boss it is a strength of 1 to 5 (the 0 is hidden: a level under 20 is strength 1), sent times 10, since the boss reads its level divided by 10 (`RobotFactory.createBoss`); the game's own boss waves come out at strength 1. The boss's presets are the bosses the game sends: the first (a saw), the second (a bazooka) and the third (a flamethrower), each at strength 1, and the later ones with all five weapons. The first boss is the default. Ticking weapons by hand makes it "custom". A guns-only boss, the default before 5 December, is one the game never sends: it only drifts, so standing on it was far easier than in play. The boss comes in the middle, as the game's waves drop it (x 0.5); left and right put it a little inside the walls, since at a wall (x 0 or 1) it lands outside the cage and walks away.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Spawn pick-ups      | A weapon, an upgrade for a weapon, or a health pack. They are spawned through the wave manager, as the game's own pick-ups are. **Weapon** (WeaponEnablerBonusCommand) sets the weapon to level 1: it gives a weapon you lack and does nothing to one you have. **Upgrade** (WeaponUpgradeBonusCommand) raises it one level, up to 4. Both select the weapon and look the same when you choose a weapon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Awards              | **Give** asks for the award through the awards manager, as the game does. As in the reference, the award request answers without data, so no voice plays (see PLAN, the fourth play). **Voice** plays the award's voice directly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Sounds and messages | Plays or stops any of the game's sounds. **Show** puts a message on screen through the game's message queue (`World.requestMessage`). The HUD has one line of text (`HUD.showWaveTitles`): it shows a message's title, and its subtitle only when there is no title, so the panel has one text field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| View                | **Physics shapes** is the original's debug view: `GameWrapper.initDebugDraw` was compiled in but switched off. It draws the game at half alpha with Box2D's shapes over it, at 30 pixels a metre, fill alpha 0.5 and 1-pixel lines, and the shapes move with the camera. **Hide HUD**. **Enemy health and level** puts a health bar over each enemy robot on the stage, with its level and its health out of the starting health its kind gets (`GlobalSettings`: InsaneSaw 50, CrazyGun 100, Blimp 100, drone 50, junk 25, boss 1500). The bar is green above half, amber above a quarter and red below. The boss shows its strength ("str 4"); a drone and junk have no level. Labels of robots partly off the stage stay inside it, below the HUD's top row (`src/testlevel/enemyLabels.ts`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Actors and errors   | The actors in the world, counted by class, and the last errors and stubs reported, as in the overlay.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

The panel turns the switches (god mode, waves off, endless ammunition, infinite jetpack, keep RoboMe free, hide
HUD) back on after every frame, so the
game's own resume or a new game cannot undo them. God mode and waves off replace one method on one object: they
replace `takeDamage` on RoboMe, and they replace `update` on the wave manager and keep it paused. Turning a switch
off removes the replacement.

## Keeping RoboMe free

Many enemies broken at once over RoboMe can trap him. That takes more than play usually brings, but it is easy to
do here. The terrain does not merge debris over him (`TerrainActor.protectActor`, set by GameWrapper), so:

- loose pieces that land on him stay there and pin him down;
- pieces that merge close by on both sides build the ground up around the spot he stands on, into a pit that is
  steeper and narrower than he can jump out of. In one test, 24 junk robots broken over him made a V six metres
  deep.

**Keep RoboMe free** removes a piece that has lain on him, above his middle, for 2 seconds. It also fills a pit he
has stood in for 2 seconds up to its lower rim, rebuilds the terrain's shapes and lifts him onto it. A pit means
ground at least 2 m higher on both sides within 3 m. Filling repeats while a pit is left, since a pile can rise
beyond 3 m. **Free RoboMe** does both at once and removes every piece touching him. Both act only on the test
level, through the terrain's public surface and `updateShapes`. `tests/unit/testlevel.test.ts` checks the pit
rule.

## Limits

- **Freeze in the background:** the game loop runs on animation frames, so a hidden tab does not run it. While
  the tab is hidden, Freeze and Speed have nothing to act on.
- **A Start game click before the menu shows is lost:** the menu replaces the game when it comes up after
  loading. That is why the button waits for the menu.
- **A DroneBopper must carry a robot:** without one it fails when it drops its cargo (a null `symbolID`), so the
  panel has no "no cargo" choice.
