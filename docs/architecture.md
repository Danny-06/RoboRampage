# Architecture of the original game

Phase 2, step 2. This is how Robo Rampage works, read from the decompiled code in
`extracted/roborampage_original/as/scripts/`. Each statement names the class (and the method, where it matters)
that shows it. Data formats, saved data, awards and `GlobalSettings` are in `docs/data-formats.md`. The numbers of
classes, uses and traps are in `reports/census/`.

"Quirk" marks behaviour that looks unintended. The port keeps quirks unless `docs/decisions.md` says otherwise.
"To check" marks something the code alone does not settle. The reference run in Ruffle should answer it.

## 1. Packages

The main SWF has 572 classes. Their roles in the port, from `reports/census/port-map.csv`:

| part | classes | content | in the port |
|---|---|---|---|
| `com.miniclip.scrapattack` | most of the 300 game classes | the game itself: actors, enemies, weapons, HUD, screens, sound, waves | port |
| `com.miniclip.box2dgame` | game | a small engine over Box2D: `World`, `BaseActor`, actions, gadgets, `Renderer`, sprite controllers | port |
| `com.miniclip.terraingame` | game | the height-field terrain and how wrecks merge into it | port |
| `com.miniclip.gameutils` | game | screens, loaders, the state machine, waves, polygon drawing | port |
| `Main`, `InputManager` | game | the document class and keyboard/mouse state | port |
| `Box2D.*` | 92 | Box2DFlash 2.1a | replace with box2dweb plus four edits (PLAN.md 4.6) |
| the rest of `com.miniclip.*` (gamemanager, services, YoMe, json) | 81 | the Miniclip portal: login, high scores, awards, avatars, tracking | replace with local stubs, or drop |
| maashaack (`system.*`, `core.*`) | 41 | a utility library | port the parts used, drop the rest |
| `fl.*` | 19 | Adobe `fl.motion` / `fl.transitions`; the game uses `Tween`, `TweenEvent`, `Regular`, `Quadratic` | port those four |
| `assets.*` | 32 | stubs of classes whose content is in the asset SWFs | replaced by the asset pipeline |
| other | 7 | Flex stubs (`mx.core.FontAsset`), mouse-wheel helpers, splash screen | port the wheel and font parts, drop the rest |

The port map counts: port 309, replace 135, drop 128.

## 2. Boot

1. `Main` is the document class:
   - `[SWF(width=600, height=600, backgroundColor=#000000, frameRate=60)]`;
   - `VERSION "v1.0.9"`;
   - `gameInfo.shortName = "robo-rampage"`.
2. `ScreenContainer`, on `ADDED_TO_STAGE`:
   - adds a `GAME_READY` listener on `MiniclipGameManager`;
   - calls `MiniclipGameManager.init(stage)`.
   - When the portal is ready, it calls `addBackground`, `services.validateLocation()` and `init()`.
   - Quirk: the handler removes the `READY` listener, not `GAME_READY`.
3. `Main.init`:
   - sets `stage.scaleMode = NO_SCALE`;
   - takes the waves URL from the flashvar `wave`, or `assets/waves.json` without it;
   - creates `ScrapAttackAudio`, which loads the title music (`ScrapAttackAudio.loadBackgroundMusic`);
   - creates a `YoMeLoader` for the player's avatar, unless `Capabilities.playerType == "StandAlone"`;
   - creates `TopLayerClass` (sound button and Miniclip link, always on top);
   - registers the screens: `LoadingScreen`, `MainMenu` (`ScrapAttackMainMenu`), `CreditsScreen`, `Highscores`,
     `GameOver` (`ScrapAttackGameOver`).
   - Standalone: it adds the game screen at once and shows the main menu.
   - In a browser: it shows `LoadingScreen` until YoMe has loaded, then adds the game screen and shows the menu.
4. `ScreenContainer.showScreen` hides and removes the current screen, adds the new one and calls `show()`.
   `ScreenContainer.addChild` keeps the top layer on top with `swapChildren`.
5. `ScrapAttackMainMenu.show`:
   - plays `TitleTheme`;
   - fills the "yome" clip inside the "robome" clip with the avatar bitmap, if there is one;
   - wires the buttons: play, credits, more games, wallpapers.
   - Pressing play runs the "robome" clip's timeline and plays the `ScrapAttackAudio.PLAY` sound (`"playSound"`).
   - `ScrapAttackMainMenu.handleEnterFrame` bobs the robot and the dropship with `sin`. When the clip reaches its last
     frame, it calls `_container.startGame()`.
   - So the game starts from the timeline. The port's timeline player must count frames exactly.
6. `ScreenContainer.startGame` calls `startLevel(0)`, which calls `showScreen("GameScreen")`.
7. `ScrapAttackGameScreen`:
   - The constructor creates `PersistencyManager`, starts `WaveLoader(ApplicationDomain.currentDomain).load(url)`
     and shows an `AssetsProgressBar`.
   - `show()` polls every 100 ms (a `Timer`) until the waves and asset SWFs have loaded.
   - Then `initGame` creates `GameWrapper(waves, yomeLoader, audio)` and `Statistics(playCount)`, and calls
     `trackData("GameStart")`.
   - On the game's `COMPLETE`: score, statistics, `saveHighscore()`, `incrementPlayCount`.
   - `hide()` destroys the game.
8. The asset SWFs (`waves.json` → `assets`) are loaded into the main SWF's `ApplicationDomain`. Graphics and sounds
   are then created by class name (`getDefinitionByName("assets." + id)` in `SpriteController.getSymbolClass`,
   `ClassUtil.getInstance` in `SoundLoader`). The port replaces this with an asset registry (trap 15, reflection:
   9 places).

## 3. The game: `GameWrapper`

`com.miniclip.scrapattack.GameWrapper` (893 lines) owns everything in a game.

### Start (`GameWrapper.start`, after `ADDED_TO_STAGE` and one more frame)

1. `prepareComposition`:
   - `Shaker`;
   - `_compo`, hidden until the first step;
   - `ScrollingBackground(null, 1.5)` with `lockH`, built from the bitmaps `assets.BgSlice01..12`
     (`ScrollingBackground.createPanels`).
2. `createWorld`:
   - `b2World(gravity (0, 8), doSleep true)`;
   - `WorldContactListener`;
   - `WorldStepDetails` with dt 1/30 and 2 velocity and 2 position iterations.
3. `AwardsManager(world)`.
4. `TerrainActor(world, 40, 0.5, Materials.SCRAP_TERRAIN)`:
   - 40 m wide, grid 0.5 m;
   - its nodes follow `zeroGround(17) - cos(x * PI / 20)`.
5. `RoboMe` from `RobotFactory(RobotPartFactory)`, placed in the middle of the surface. Then:
   - `CageActor(Rectangle(0, -5, 20, 40))`, the play area: a roof and two side walls (`CageActor.createBodies`);
   - `adjustCage`;
   - `terrain.protectActor(robome)`.
6. `initComposition`:
   - `RendererCamera(600, 600, 30, 1)`, i.e. 30 px per metre;
   - `ScrapAttackRenderer(world, camera, small avatar bitmap)`;
   - camera target window (10, 7, 20, 15);
   - `InputManager.init(renderer, 30)`;
   - P toggles pause.
7. `initSoundFX` loads the game sounds (`ScrapAttackAudio.initSoundFX`).
8. The `HUD(robome, camera)`, with pause and sound buttons.
9. `initWaves`:
   - `WavePlayer(waves, 125, 0)`;
   - `WaveCreator`;
   - `WaveManager(world, HUD, factory, player, creator, 5)` with terrain, hero, cage and action zone;
   - then `start()`.
10. `SharedObject.getLocal("roboRampage")`.
11. An `ENTER_FRAME` listener runs `step()`.

### One frame (`GameWrapper.step`, while running)

The order is fixed. The port must keep it.

1. `world.step()` (section 4).
2. `scrollingBG.update()`: parallax at 1/1.5 of the camera, vertical only.
3. `renderer.update()`, in this order:
   - the camera follows its window;
   - every sprite controller copies its actor's position and angle;
   - the parallax panels;
   - the renderer is moved and scaled to the camera;
   - `EffectsManager.update`: particles and the frame-rate guard.
4. `shaker.update()`, then `_compo` is offset by the shake.
5. The step counter `_stpCnt`:
   - at 1, the composition becomes visible and `INIT` is sent;
   - at 49, `camera.inertia = 5`;
   - above 100, `updateTargetWindow` every frame.
6. `waveManager.update()` pauses the wave timer while 5 or more required enemies are alive.
7. `HUD.update()`.
8. Keys 1–4 (key codes 49–52) select a weapon.

Other things happen outside this order:

- Timers: the waves (125 ms), statistics (1 s), the game over sequence (1 s), the asset poll (100 ms) and delayed
  sounds.
- Every particle's own `ENTER_FRAME` listener (`ParticleController.setDisplayObject`).
- Wall-clock reads (`Date.getTime`, `getTimer`):
  - emitter intervals (`Emitter.update`);
  - the minimum interval in `LimitedPool` and `RandomPool`;
  - the frame-rate guard (`EffectsManager`);
  - award timing (`RoboMe.step`, `GameWrapper.reviewAwardsOnEnemyKilled`).

To check: the order in which Flash fires `ENTER_FRAME` listeners on different display objects, and when `Timer`
events fire relative to frames. Section 11 lists what the port assumes. Phase 4 looked these up; see "Flash's
frame sequence" below.

### Flash's frame sequence (looked up in Phase 4, 3 December 2026)

Source: Adobe's ActionScript 3.0 reference, pages `flash/events/Event`, `flash/display/DisplayObject`,
`flash/display/MovieClip`, `flash/utils/Timer`, `flash/utils` (package functions) and
`flash/events/EventDispatcher` on help.adobe.com. **Documented** below means stated on those pages.
**Assumed** means not stated there; the runtime does it this way and it is to be checked against the projector if
a difference shows up.

Documented:

- `enterFrame`: "Dispatched when the playhead is entering a new frame." It is a broadcast event: it goes to
  every display object with a listener, **including those not on the display list**. It does not bubble.
- `frameConstructed` comes after the constructors of the frame's display objects have run and before frame
  scripts; `exitFrame` comes when the playhead leaves the frame, after the frame scripts.
- `added` comes before `addedToStage`, `removed` before `removedFromStage`. `added` and `removed` bubble;
  `addedToStage` and `removedFromStage` do not. `activate` and `deactivate` are broadcast, without capture or
  bubble phase.
- Listeners: higher priority first; equal priority in the order they were added. Adding the same listener again
  does not change its priority. A listener added during a dispatch does not run in the current phase; one removed
  during a dispatch still runs for that dispatch. Capture listeners run only in the capture phase; others in the
  target and bubble phases.
- `Timer`: events come "at slightly offset intervals" depending on the frame rate; the example is an 80 ms timer
  at 10 fps that fires close to every 100 ms. "Timer frequency is limited to 60 frames per second." `stop()` then
  `start()` runs the remaining repetitions.
- `getTimer()`: integer milliseconds since the virtual machine started. `setTimeout` runs a function once after
  a delay in milliseconds and returns an id for `clearTimeout`.

Assumed (the runtime's order of one tick):

1. Input events that arrived since the last tick, in arrival order.
2. Timers and timeouts whose time has come, in the order of their due time; each at most once per tick.
3. Every playing clip moves its playhead (`currentFrame` changes).
4. `enterFrame` to every listener, in the order the objects first registered for it.
5. The new frames' children are placed, moved and removed.
6. Frame scripts (in this game only `stop()` on a last frame).
7. Render.

In the runtime this is `runTick` in `game/src/runtime/player.ts`. Step 1 also delivers the events that browser
callbacks queued since the last tick (a sound ending, a file loaded: `game/src/runtime/later.ts`), after the
input events. A clip created during a tick shows its first frame at that tick's render and moves on from the next
tick. Steps 3 and 5 walk the stage's whole tree, so clips inside any container play.

`frameConstructed` and `exitFrame` are not used by the game and not implemented. `gotoAndStop` and `gotoAndPlay`
build the target frame at once. A clip off the display list does not play (Flash keeps playing it until it is
garbage-collected; `docs/deviations.md`).

### Pause (`GameWrapper`)

- Pause starts from `Event.DEACTIVATE`, the P key, or the HUD button. `Event.ACTIVATE` and a mouse-down resume.
- `freezeRender` draws the composition into a `BitmapData` and shows that while paused.
- The waves and sounds pause. `SoundPool.pause` sets the volume to 0; the sounds keep running.
- `InputManager.handleDeactivate` clears all keys.

### Events from the world (`GameWrapper`'s world listeners)

| event | effect |
|---|---|
| `SoundMessage.SOUND` / `SOUND_STOP` | `ScrapAttackAudio.play/stop`. `ExplosionMedium` and `ExplosionLarge` also shake the screen (strength 2). |
| `TextMessage` | HUD text |
| `AssetMessage` | an instruction clip from the asset SWFs, on the HUD |
| `GameEvent.AWARD_REQUEST` | `AwardsManager.giveAward` |
| `AWARD_GIVEN` / `AWARD_NOT_GIVEN` | voice and message |
| `Event.ADDED` / `REMOVED` (actor) | kill awards, game over |
| terrain `Event.CHANGE` | `handleTerrainChange`: cage, bulldozing at the cage edges, height awards, score |

### End of a game

- When `RoboMe` is removed (health 0), the game shows a `RoboMeDefeated` wreck and starts a `GameOverSequence`:
  - a 1 s `Timer` that ticks 12 times;
  - "OUT OF ENERGY" with its voice at 1 s;
  - "NEW HEIGHT RECORD!" at 3 s, or the score;
  - "TOTAL SCORE: n" every second after that;
  - `GameOverTheme` at the start.
- When the wreck is removed, `finishGame`:
  - stops the frame listener and input;
  - writes the high score (see the quirk in `docs/data-formats.md`);
  - sends `COMPLETE`.
- `handleWaveStart`: a wave with `requiredSize > 0` widens the play area (`setGameWidth`).

## 4. World and actors (`com.miniclip.box2dgame`)

### `World.step`

1. `stepActors`: each active actor's `step(dt)`, in list order.
2. `processQueues`, in this order:
   - removals;
   - then destructions;
   - then additions. Quirk, important for the port: only one actor is added per step (`shift`). A burst of spawns
     enters the world over several frames.
3. `b2World.Step(dt, 2, 2)`, then `ClearForces`.
4. `WorldContactListener.step`: collisions are queued during `Step` and delivered here (see below).
5. `processDamageQueue`.

The world sends `Event.ADDED` / `REMOVED` as a `GameEvent` carrying the actor. It also relays messages:

- `requestMessage`, `requestSoundEffect`: `SoundMessage`, `TextMessage`, `AssetMessage`;
- `giveAward`: `AWARD_REQUEST`.

### Collisions (`WorldContactListener`, `ContactNotification`)

- `BeginContact` makes one notification per contact and a mirrored copy (A and B swapped). It queues both only if
  both bodies belong to actors.
- The location is the manifold's first point.
- `processQueue` runs after `Step` and calls `actorA.boxgame::notifyCollision`, then `onCollision`.
- So every actor sees itself as `actorA`.
- Only `BeginContact` is used. `EndContact`, `PreSolve` and `PostSolve` are not overridden.

### `BaseActor`

- A `BaseActor` holds bodies, joints and gadgets. `b2Body.userData` is the actor (`BaseActor.addBody`).
- Lifecycle:
  - the constructor calls `createBodies(filter)`, then deactivates the bodies;
  - `boxgame::addToWorld` activates them and calls `onAddedToWorld`;
  - `removeFromWorld` deactivates them;
  - `destroy` destroys them.
- Health:
  - `takeDamage` lowers health while it is above 0;
  - at 0 or below, `checkHealth` calls `world.removeActor`.
- `step(dt)` steps the gadgets (weapons, jetpack) and clears the kinematics cache.
- `position`, `linearVelocity`, `angle` and `angularVelocity` are read from the first body and cached until the next
  step (`BaseActor.kinematics`).
  - The cache returns the same `Point` objects each time. Callers that keep a `position` see it change. The port
    must keep that sharing or copy at the same places.
- The `boxgame` namespace (`com.miniclip.box2dgame.boxgame`) hides the lifecycle methods from game code. In
  TypeScript it becomes ordinary methods with a naming convention.

### Class tree (from the `extends` clauses)

- `BaseActor`:
  - `TerrainActor`, `CageActor`, `Debris`, `RoboMeDefeated`, `TazerRay`, `BazookaAimCursor`;
  - `BallActor` → `BonusActor`, `Explosion`;
  - `Projectile` → `Bullet`, `FlamethrowerBullet`, `Granade`, `Rocket` → `MiniMissileFollowingRocket`,
    `RocketFollowingMouse`;
  - `CharacterActor` → `BaseRobot`:
    - `Blimp`, `BossActor`, `DroneBopperActor`, `JunkRobot`;
    - `LandRobot` → `RoboMe`, `InsaneSaw`, `CrazyGun`.
- Each enemy is built by an `ActorBuilder` subclass (`BlimpBuilder`, `BossBuilder`, `CrazyGunBuilder`,
  `DroneBopperBuilder`, `InsaneSawBuilder`, `JunkBuilder`, `RoboMeBuilder`) through `RobotFactory`.
- Health per kind comes from `GlobalSettings`.

### Actions and controllers

- A character is driven by `Action` objects passed to `performAction`. There are 14 subclasses: `Stand`, `Walk`,
  `Run`, `Jump`, `Fly`, `Turn`, `Shoot`, `StopShooting`, `Aim`, `Duck`, `JetPackAction`, `ChangeWeapon`, `Shield`
  and `SpinSaw`.
- `HeroController.step`, every step:
  - On the ground (or ducking), up gives `Jump` once per press and down gives `Duck`.
  - In the air, up drives the jetpack while falling or while it is already on.
  - Otherwise left and right give `Walk(±1)`, or `Stand`.
  - The mouse gives `Shoot(point)` or `Aim(point)`, and a release gives `StopShooting`.
  - Weapon changes come from Delete / Page Down, Q / E, or the mouse wheel.
  - Keys: arrows, WASD, and numpad 8/4/6/2 (key codes 104, 100, 102, 98).
- `InputManager` (static):
  - It keeps a key map filled by stage `KEY_DOWN`/`KEY_UP`, and the left mouse button.
  - Mouse position: `InputManager.getMousePosition` returns `renderer.mouseX/Y`, i.e. pixels in the renderer's own
    space after the camera transform. `HeroController.stepAction` divides by 30 to get metres. The port must
    compute the mouse the same way, through the inverse of the camera transform.
  - The wheel goes through `MouseScrollDispatcher` (±3 per notch, read once). The port uses the DOM `wheel` event.
  - Key codes are Flash key codes, which match `KeyboardEvent.keyCode` in browsers for these keys (trap 18).

### Weapons (`BaseWeapon`, `Gun`, `UpgradeableGun`)

- `BaseWeapon.step` counts steps, not seconds. `reloadTime` and `actionTime` are numbers of physics steps. A weapon
  fires when it is pushed and ready. It becomes ready again after `reloadTime` steps, if it repeats automatically
  or has been released.
- The hero has `MachineGun`, `Bazooka`, `Flamethrower` and `Tazer`, all `UpgradeableGun`. Each has upgrade levels;
  reaching the top gives an "on max" award.
- Enemy weapons are `Gun` subclasses (`BossBazooka`, `BossFlamethrower`) or are inside the enemy classes.

## 5. Terrain: the scrap pile (`com.miniclip.terraingame`)

This is the game's main mechanic: destroyed robots become wreckage, and the wreckage becomes ground.

- `TerrainSurface` is a height field:
  - `surfaceNodes` holds y values every `gridH` (0.5 m), snapped to `gridV` (0.2 m);
  - smaller y is higher (screen coordinates);
  - `getElevationAt(x)` interpolates linearly and clamps x to the ends;
  - `bulldoze(x, dir)` flattens everything beyond x to the height at x.
  - Quirk, important for the port: `highestElevationPoint` and `lowestElevationPoint` are only updated when the
    getters `highestElevation` and `lowestElevation` run. A read of the point before the getter gives a stale value.
    The port must call them in the same order.
  - Quirk: `getPolygonNodes` has `if(!param1 == -1)`, which is never true, so the bottom margin is always the
    argument.
- `TerrainActor`:
  - one static body;
  - one 4-sided fixture per grid cell, from each pair of nodes down 5 m;
  - plus a flat 5 m-deep piece 10 cells wide at each end (`getConvexPolygons`).
  - `updateShapes` rebuilds every fixture after a change and sends `Event.CHANGE`.
  - `onCollision` with a `TerrainAwareActor` calls `detectTunneling`, which merges a body that fell through.
- `Debris`, the wreck pieces:
  - Every `minLifeSpan + 1` steps it checks whether it is asleep, resting (slow and touching the terrain near the
    surface) or below the surface.
  - If so, `mergeWithTerrain` calls `TerrainActor.mergeFixtures`.
  - When the merge succeeds, the debris is destroyed (`World.destroyActor`).
- `Box2DTerrainBlender.blend`:
  - It samples the debris fixtures on the terrain grid with `b2Shape.TestPoint`, top down per column.
  - It raises the surface nodes to the top of the debris (`addNodes`).
  - Then it limits steps between neighbours to 1 m, in two passes (`preventLongSegments`).
  - With a protected actor (the hero), it works on a copy and accepts the result only if the hero's feet (x and
    x ± 0.7) stay within 1 m above the new surface. So wreckage never buries the hero.
- Drawing (`TerrainSpriteCtrl`, `TerrainRenderer`):
  - The surface is filled with the `TerrainTexture01` bitmap through `beginBitmapFill`, with a 2 px outline. The
    outline is jittered by a fixed table of 100 random offsets (`TerrainRenderer.drawSegment`).
  - The surface is redrawn only after a change (`_mustDraw`).
  - When a `Debris` actor is removed, `ScrapAttackRenderer.removeController` takes its picture
    (`DebrisSpriteCtrl.getBitmap` → `Rasterizer.rasterize`, a `BitmapData.draw` of the sprite with its rotation).
    `TerrainSpriteCtrl.addDebris` then:
    - darkens and greys it with a `ColorMatrixFilter` (a random 0.2–0.5 grey level);
    - stamps it into one growing debris bitmap with `Rasterizer.blit` (`copyPixels` with alpha, enlarging the bitmap
      when needed);
    - crops that bitmap to its top 700 rows once it is taller than 800.
  - So the pile's look is baked pixels, not live sprites. This is the main `BitmapData` user, and it is in the spike.
  - A thin line follows the highest point, moved with an `fl.transitions.Tween` (`renderHeightInfo`).

## 6. Rendering (`com.miniclip.box2dgame.rendering`, `com.miniclip.scrapattack.rendering`)

- `Renderer` is a `Sprite` with three layers: background, compo and overlay.
  - It listens to the world's `ADDED`/`REMOVED` and creates or destroys one sprite controller per actor.
  - It keeps them in a weak `Dictionary` and updates them with `for each`. The update order is the Dictionary's
    order. It does not affect drawing, which depends on the layers.
- `ScrapAttackRenderer.init` adds six layers inside compo, from back to front:
  1. hero legs;
  2. terrain (also debris and bonuses);
  3. enemies;
  4. bullets;
  5. hero weapon;
  6. effects.
- `ScrapAttackRenderer.getSpriteController` picks the controller by actor class, with an `is` chain in a fixed
  order. The order matters: `FlamethrowerBullet` comes before `Bullet`, and `Rocket` before `Projectile`.
- `SpriteController.getSymbolClass` looks up `"assets." + symbolID` by name and falls back to an empty `Sprite`.
  `ActorSpriteCtrl.update` sets x and y (metres × 30) and the rotation (radians → degrees).
- Robot sprites (`RobotSpCtrl` and subclasses):
  - They play poses as `MovieClip` frame labels (`gotoAndPlay`), 59 timeline places in total (trap 8).
  - `RoboMeSpCtrl` (15 places) and `BossSpCtrl` lead.
  - `Tinter` and `RobotSpCtrl` flash hits with `ColorTransform` (trap 10).
- `RendererCamera`:
  - It has a 600×600 view, scale 30 and a target window in metres.
  - `update` first changes the zoom (`adjustZoomToWindow`, eased by `inertia`).
    - It moves toward the zoom that fits the window in the view, but only when that zoom is below 1.
    - Otherwise it keeps the current zoom. So the camera zooms out as the play area grows and never zooms back in.
  - Then it moves the view by the window's overflow, eased by `inertia` unless the move is under 1 px.
  - `Renderer.adjustToCamera` sets `x = -position.x`, `y = -position.y` and `scale = zoom`.
- `ScrollingBackground`: 12 bitmap slices stacked upward from y = 600, scrolled at 1/1.5 of the camera, clamped
  to their bounds. Horizontal scrolling is locked.
- Effects:
  - `EffectsManager` holds `Shaker` and `EmitterManager`.
  - About every 61 frames it measures the frame rate by wall clock. If the eased average drops below 40, it turns
    emitters off for the rest of the game.
  - Note for the port: a slow browser tab or a background tab can trip this. The port should keep the rule but
    measure only while visible (a decision for `docs/decisions.md`).
- Particles:
  - `Emitter` subclasses (smoke, sparks, ricochets, shell ejection, explosions, rocket smoke) make particles at
    wall-clock intervals.
  - Each particle (`ParticleController`) moves by its own `ENTER_FRAME` listener and lives a fixed number of frames
    (`startLife`, 40 by default).
  - The views are tiny bitmaps or clips (`BitmapParticle`, `MovieClipParticle`, `SpriteParticle`).
- `Explosion` is a sensor `BallActor`:
  - On its first step it ray-casts outwards (`ExplosionRayCast`).
  - It pushes bodies (force × 25) and damages each actor once. It never damages its owner, or another enemy when
    the owner is an enemy.
  - The sound depends on the damage: above 40 large, above 20 medium, otherwise small.
  - It lives 1.1 s of game time.
  - Its picture is `Explosion00`–`03`, by radius.
- Pause shows a bitmap copy of the composition (`GameWrapper.freezeRender`, `BitmapData.draw`).

## 7. State machines (`com.miniclip.gameutils.statemachine`)

- `FiniteStateMachine` has current, previous and next states.
  - `changeState(s)` calls `exit` on the old state, then `enter(fsm)` on the new one, then sends `Event.CHANGE`.
  - `update(dt)` updates the current state.
  - `gotoPreviousState` and `gotoNextState` exist.
- `Transition extends State` is a state with a duration.
  - Each update it hands its `nextState` to the machine and adds `dt` to its elapsed time.
  - At `duration` (if it is 0 or more) it calls `gotoNextState`.
  - All robot and enemy states are `Transition`s: `RobotState` and `EnemyRobotState`.
- Machines:
  - `RoboMeStateMachine`: Standing, Running, Jumping, Ducking. The first landing plays `ExplosionMedium`.
  - `EnemyStateMachine` subclasses:
    - `InsaneSawStateMachine`: Following, Charging, Excited, Defending, Turning;
    - `CrazyGunStateMachine`: Following, Cocking, Attacking, Throwing, Cackling, Turning;
    - `BlimpStateMachine`: Travelling, DeployingGun, Attack, RetractingGun, PreBombing, Bombing, PostBombing;
    - `DroneBopperStateMachine`: FlyState, CargoState, DropState;
    - `BossStateMachine`: 21 states, Normal plus deploy, idle, attack and retract for saw, gun, flame, bazooka and
      "poop enemies". `NormalState` picks among the weapons the bit mask allows (see `docs/data-formats.md`).
- `RoboMe.step` calls `_fsm.update()` with no argument, so dt is 1 per step. The states therefore count steps.
- The state classes import only `flash.geom.Point` and `Rectangle` (checked by grep over the `states` folders and
  `fsm`). They are pure logic and port directly.

## 8. Waves

The details are in `docs/data-formats.md`. In short:

- `WaveLoader` builds `Wave`s from `waves.json`.
- `WavePlayer` sends `SPAWN` for each item when its time has passed, on a 125 ms `Timer`. It sends `WAVE_FINISHED`
  for timed waves.
- `WaveManager`:
  - creates actors (`createActor`, placement in `changePositionAndVelocity` and the `add*` methods);
  - tracks required actors;
  - moves to the next wave when none is left;
  - appends generated waves after the last one;
  - holds the timer while 5 required enemies are alive.

## 9. Audio (`com.miniclip.scrapattack.sound`)

- `ScrapAttackAudio extends SoundManager`. It maps each sound ID to a pool (`_soundList`).
  - `play(id, position, delay)` with `delay > 0` waits on a `PlayDelay` (a one-shot `Timer`).
- Sounds are library classes from `audio.swf` (`assets.audio.<id>`), created by `SoundLoader` through
  `ClassUtil.getInstance`.
- Volumes: voice 1, music 0.9, high 0.6, medium 0.3, low 0.1.
- Pools (`soundpools`):
  - `SoundPool` plays freely.
    - A request made before the sound has loaded is kept and played on load.
    - Looping sounds use a loop count of 16,777,215.
  - `CrossFadingPool` (the music) fades out everything playing and fades the new piece in over 2 s
    (`fl.transitions.Tween` on volume). It ignores a request for the piece already playing.
  - `LimitedPool`:
    - `TYPE_REPLACE_OLD_SOUND` (the default) restarts a sound that is already playing;
    - `TYPE_LEAVE_OLD_SOUND` ignores the request while it plays;
    - an optional minimum interval uses the wall clock.
  - `RandomPool` plays a random sound of the pool (the bullet ricochets).
    - Quirk: it reuses its `param1` argument as the loop variable of `for(param1 in _soundEntities)`. The "stop the
      same sound first" step therefore looks up the last key iterated, not the requested one.
    - The random choice depends on Dictionary iteration order.
- `SoundManager.pause(true)` sets every pool's volume to 0. Sounds are not stopped.
- The "award already given" voices are the award voices started at 1,000 ms into the clip
  (`ScrapAttackAudio.initSoundFX`, the last argument of `loadSound`).
- Music:
  - `TitleTheme` in the menu;
  - `GameTheme01` from wave 0;
  - `BossFightTheme` for bosses;
  - after a boss, `GameTheme01`/`02`/`03` by height;
  - `GameOverTheme` at the end.

## 10. HUD and screens

- `HUD extends Component`:
  - health and power bars (`HealthBar`, `PowerBar`, both timeline clips);
  - the height score in feet (`HUD.updateScore`);
  - text and instruction messages;
  - the junk arrow (`showJunkArrow`);
  - the pause and sound buttons;
  - an `ENTER_FRAME` listener and some timers (trap census: HUD 5 clock places, 4 timeline places).
- Screens (`gameutils.gamemenus`):
  - `BaseScreen(container, gfxClass, musicClass)` creates the screen's graphics clip and wires `btnBack` to the
    main menu.
  - `MainMenu` and `ScrapAttackMainMenu` are described in section 2.
  - `CutScene` plays a clip with `ENTER_FRAME` and timeline calls.
  - `Highscores` and `GameOver` (`ScrapAttackGameOver`) use the portal's high scores; they are replaced in the port.
- Links that leave the game (more games, wallpapers, webmaster; `navigateToURL` in `MainMenu` and
  `ScrapAttackMainMenu`) point to the portal's site. They are dropped or replaced in the port.

## 11. What the port depends on (and what to check)

| topic | what the game relies on | where | to check in the reference run |
|---|---|---|---|
| frame rate | 60 fps; one physics step of 1/30 s per frame | `Main`, `GameWrapper.step`, `WorldStepDetails` | game speed against wall clock |
| frame order | `GameWrapper.step` order as above; particle listeners on their own | `GameWrapper`, `ParticleController` | — |
| `ENTER_FRAME` order across objects | particles may run before or after the game step | Flash | visual only, 1 frame |
| timers | the waves tick every 125 ms whatever the frame rate | `WavePlayer` | timer delivery when frames are slow |
| additions | 1 actor per step | `World.processQueues` | — |
| collisions | delivered after `Step`, mirrored | `WorldContactListener` | — |
| shared `Point`s | `position` returns a cached object | `BaseActor.kinematics` | — |
| getters with side effects | elevation points | `TerrainSurface` | — |
| randomness | `Math.random` in waves, enemies, terrain jitter, particles | many | add a seedable source for tests |
| wall clock | awards (2 min dodger, 1.5 s kills), emitters, sound intervals, frame-rate guard | `RoboMe`, `GameWrapper`, `Emitter`, pools, `EffectsManager` | — |
| reflection | `assets.*` names for graphics and sounds | `SpriteController`, `SoundLoader`, `ScrapAttackRenderer`, `ScrollingBackground` | asset registry covers every name |
| saved data | two SharedObjects whose names differ only in case | `PersistencyManager`, `GameWrapper` | whether they are separate files |
| portal | login, high scores, awards, tracking | `MiniclipGameManager` users (26 places) | the game runs without it (standalone path) |
