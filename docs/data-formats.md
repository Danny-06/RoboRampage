# Data formats

Phase 2, step 6. What the game reads and writes, taken from the decompiled code in
`extracted/roborampage_original/as/scripts/` and from the shipped `waves.json`. Each statement names the class it
comes from. "Quirk" marks behaviour of the original that looks unintended. The port keeps quirks unless a decision in
`docs/decisions.md` says otherwise.

## 1. `waves.json`

The file is at `original/site/games/robo-rampage/es/assets/waves.json` (3,089 bytes). It is the only copy in the
archive. `Main.init` uses `assets/waves.json` unless the flashvar `wave` names another URL.

### Loading

- `LevelLoader.loadLevelData` fetches the file with `URLLoader`. It decodes it with the portal's
  `com.miniclip.serialization.json.JSON.decode`, not the native `JSON`. That decoder accepts the file's tabs and
  spaces. The port should check that the native `JSON.parse` reads the file the same way, and it does need the file
  to be strict JSON (it is).
- `LevelLoader.handleLevelDataLoaded` reads `assets`. If the list is not empty, `AssetLoader` loads every SWF into
  the given `ApplicationDomain`. Without assets, it reports complete at once.
- `AssetLoader.notifyReady` waits another 500 ms (a one-shot `Timer`) before it sends `COMPLETE`.
- Quirk: `AssetLoader.load` with a single `String` calls `loadFile(_loc2_)`, an unset variable. The game only passes
  an array, so this does not matter.
- `WaveLoader.notifyCompleteEvent` builds the waves and then sends `COMPLETE`.

### Top-level fields

| field | type | use |
|---|---|---|
| `namespaces` | array of strings | `["assets."]`. No class reads it (no read found by the census or by grep). |
| `assets` | array of URLs | the 15 asset SWFs, loaded by `AssetLoader` into the current domain so `getDefinitionByName` finds their classes |
| `waves` | array of wave objects | built into `Vector.<Wave>` by `WaveLoader.buildWaves`; an entry that builds to `null` is skipped |

### Wave object (`WaveLoader.buildWave`)

`type` is read as `int(type)`, with 0 when missing. The JSON type numbers are not the same as `WaveTypes`.

| JSON `type` | built by | fields read | result |
|---|---|---|---|
| 1, 2 | `WaveLoader` itself | `duration` (s; read only if it is a Number, then `int(duration) * 1000`), `requiredSize`, `items` | `Wave(type, ms, items, requiredSize)`. Type 1 = `WaveTypes.NORMAL`, type 2 = `WaveTypes.TIMED` |
| 3 | `WaveCreator.createRandomWave` | `difficulty` (default 1), `enemies` (6-digit string), `weapons` (4-digit string), `health` (Boolean), `requiredSize` | a random NORMAL wave |
| 4 | `WaveCreator.createJunkWave` | `junkCount` (default 10), `requiredSize` | a TIMED "Junk drop!" wave. Not used in the shipped file. |
| 5 | `WaveCreator.createBossWave` | `difficulty` (default 1), `weapons`, `bossweapons` (5-digit string, default `"11111"`), `health`, `requiredSize` | a NORMAL boss wave |
| 6 | `WaveCreator.createSuccessWave` | `text` | a TIMED 6,000 ms message wave. The file's `duration: 8` is not read. |
| other | none | none | `null`, so it is skipped |

`WaveTypes`: `SKIP` 0, `NORMAL` 1, `TIMED` 2.

`WavePlayer.handleTimer` ends a TIMED wave when the elapsed time exceeds `duration`. It ends a SKIP wave at once. A
NORMAL wave ends when `WaveManager.removeRequiredActor` sees no required item left.

### Item object (`WaveLoader.buildWaveItem`)

| field | type | read as |
|---|---|---|
| `time` | seconds | `uint(time) * 1000`. Fractions are dropped, so 1.5 becomes 1,000 ms. |
| `type` | `"actor"`, `"text"`, `"asset"`, `"sound"` | `String(type)` |
| `details` | object | kept as it is |
| `required` | Boolean | only if it is a Boolean, otherwise false |

`details` by item type (`WaveManager.spawnWaveItem`, `WaveManager.createActor`):

- `text`: `title`, `subtitle`, `duration` (s, default 5). Shown as a `TextMessage`.
- `asset`: `name`, the class name of an instruction clip such as `assets.Instructions_MoveAndShoot`, and `duration`
  (default 5). Shown as an `AssetMessage`.
- `sound`: `id`, `action` (`"stop"` stops it; anything else plays it), `delay`. Sent as a `SoundMessage`.
- `actor`: `actor` names one of the `ActorIDs`:
  - `Blimp`, `InsaneSaw`, `CrazyGun`, `DroneBopper`, `Junk`, `Boss`, `WeaponEnabler`, `WeaponUpgrade`,
    `HealthPack`. `Crate` appears only in `createWaitingWave`, which nothing calls.
  - `x` is a position from 0 to 1 across the cage. Exactly 0 or 1 means it enters from the side, with sideways speed
    (`WaveManager.changePositionAndVelocity`).
  - `level`, `weapons` (boss, binary string), `weaponID` (0 minigun, 1 bazooka, 2 flamethrower, 3 tazer), `type`
    (junk kind), `cargo` (`{actor?, details}` for a DroneBopper).
  - `bonus`: `{actor, details, probability}`, an extra actor passed to the new actor.
  - An unknown `actor` throws, from `WaveManager.createActor`.
  - Quirk: `createActor` reads `details.actor` before it checks that `details` exists.
  - Quirk: for `cargo`, `createActor` passes `cargo.actor` as the WaveItem's type and leaves the actor ID inside
    `cargo.details.actor`. `WaveCreator` always fills `details.actor`, so that still works.

### Digit strings (`NumberUtils.bin2uint`, `WaveCreator.getEnemyLevelsFromString`)

- `bin2uint` reads the string right to left. Any character that is not `"0"` sets that bit. `"333323"` therefore
  gives 63.
- `enemies` has six digits, left to right: junk, drone-with-gun, drone-with-saw, crazy gun, blimp, insane saw. The
  bits come from `WaveFlags.ENEMY_BITS_*`: insane saw 1, blimp 2, crazy gun 4, drone+saw 8, drone+gun 16, junk 32.
- The same string also gives the enemy levels: `getEnemyLevelsFromString` turns each character into a `uint`,
  index 0 first.
- Quirk: `WaveCreator.addRandomEnemiesToWave` reads the levels off by one position:

  | enemy | level index read |
  |---|---|
  | insane saw | 4 (the blimp's digit) |
  | blimp | 3 (the crazy gun's digit) |
  | crazy gun | 2 |
  | drone+saw | 1 |
  | drone+gun | 0 |

  Junk takes no level. The last digit (the saw's own) is used only as an on/off bit. The port must keep this
  mapping, or the difficulty changes.
- `weapons` has four digits, left to right: tazer 8, flamethrower 4, bazooka 2, minigun 1 (`WaveFlags.WEAPONS_BITS_*`).
- `bossweapons` has five digits. They become a bit mask through `bin2uint` in `WaveManager.addBoss`, and the mask
  goes to `BossStateMachine`.
  - Left to right, the digits are: poop enemies 16, flame 8, guns 4, bazooka 2, saw 1 (`BossWeapons`).
  - The shipped bosses use saw (`00001`), bazooka (`00010`) and flamethrower (`01000`). Guns and poop enemies
    appear only in the generated boss after wave 19, which uses `"11111"`.
- The boss `level` is the wave difficulty. `RobotFactory.createBoss` turns it into
  `BossConfig.aggressiveness = clamp(floor(level / 10), 1, 5)`. All three shipped bosses (levels 5, 9 and 14)
  therefore get aggressiveness 1. The first generated boss (level 28) gets 2.

### Random waves (`WaveCreator`)

- `createRandomWave(d, flags)`:
  - The enemy budget is `200 + d*50` health points. The weapon budget is `200 + d*40`.
  - A health pack comes first if asked for, at 0 s. Weapon upgrades follow (see below).
  - Then enemies until the budget is spent. Each enemy kind is picked at random from a pool where blimp and saw
    count twice.
  - Each enemy costs its health from `_enemiesHealth`: saw 50, blimp 100, crazy gun 100, drones 150, junk 10.
  - Enemies are spaced `random * 1.5 * max(5 - d*0.1, 1)` seconds apart.
  - Every enemy is `required`.
- `addRandomWeaponsToWave`:
  - Upgrades start 2 s after the given start. Each costs 500 of the budget, so a budget of 200 to 700 gives one
    upgrade and 701 to 1,200 gives two.
  - Upgrades are spaced 0.5 s apart, or 3 s for a boss wave.
  - Then their `x` values are respread evenly across the cage.
  - Quirk: the cost is looked up by the random index into the allowed list, not by weapon ID. All costs are 500, so
    the result is the same.
- `createBossWave(d, bossweapons, weapons, health)`:
  - sound `BossFightTheme` at 0 ms;
  - `VoiceHeavyEnemyAttacking` at 900 ms;
  - the text "HEAVY ENEMY\nATTACKING!" at 1,000 ms;
  - a health pack at 2,000 ms, if asked for;
  - the required `Boss` (x 0.5, `level` d) at 4,000 ms;
  - weapon upgrades with a budget of `200 + d*40`.
- `createSuccessWave(text)`: a 6,000 ms TIMED wave with `TextMessage(3, text)` at 0 ms, `VoiceAwesome` at 500 ms and
  a health pack at 5,000 ms.
- `createJunkWave(n)`: "Junk drop!", then `n` junk items 0 to 2 s apart.
- All of this uses `Math.random()`. A port that needs the same waves for a test must add a seedable random source.
  `Math.random` is listed under trap 12.

### The shipped waves

There are 20 entries:

| # | type | content |
|---|---|---|
| 0 | 2 (8 s) | welcome text and voice, `GameTheme01`, instructions "move and shoot" at 4 s |
| 1 | 3 | d1, enemies `000001`, no weapons |
| 2 | 3 | d2, `000011`, weapons `0010` |
| 3 | 2 (8 s) | bazooka upgrade, "change weapons" instructions at 5 s |
| 4 | 3 | d3, `333323`, `0001` |
| 5 | 3 | d4, `444334`, `0010`, requiredSize 20.5 |
| 6 | 5 | boss d5, bossweapons `00001`, weapons `0001` |
| 7 | 6 | "AWESOME!" |
| 8 | 3 | d6, `443442`, `0100`, requiredSize 21.5 |
| 9 | 3 | d7, `533552`, `0010` |
| 10 | 3 | d8, `534552`, `0100`, requiredSize 22 |
| 11 | 5 | boss d9, `00010`, `0010` |
| 12 | 6 | "AWESOME!" |
| 13 | 3 | d10, `443445`, `1000`, requiredSize 24 |
| 14 | 3 | d11, `533555`, `1010`, requiredSize 24.5 |
| 15 | 3 | d11, `533555`, `0011`, requiredSize 24.5 |
| 16 | 3 | d12, `555555`, `0101`, requiredSize 25 |
| 17 | 3 | d13, `521323`, `0100`, requiredSize 25 |
| 18 | 5 | boss d14, `01000`, `1000` |
| 19 | 6 | "AWESOME!" |

`requiredSize` widens the play area. `GameWrapper.handleWaveStart` calls `setGameWidth` when it is above 0.

### After the last wave (`WaveManager.nextWave`, `createRandomWaveSet`)

- When the current wave is the last one, `WaveManager` appends seven waves:
  - five random waves at difficulty 23, 24, 25, 26, 27 with all enemies (default levels 5) and all weapons;
  - a boss wave at difficulty 28 with all boss weapons;
  - "Well Done!".
- The counter `_currentDifficultyLevel` starts at 23 and keeps rising, so the game never ends by running out of
  waves.
- Note: the shipped waves stop at difficulty 14. The jump to 23 is in the code.

### Timing

- `GameWrapper.initWaves` creates `WavePlayer(waves, 125, 0)`. The wave clock is a 125 ms `flash.utils.Timer`,
  separate from the frame loop (trap 13, clock). On each tick, `WavePlayer.handleTimer` first sends every due item,
  then adds 125 ms.
- `WaveManager.update` runs every frame from `GameWrapper.step`. It pauses the wave timer while 5 or more required
  enemies are alive (`maxEnemyCount` 5), and resumes it otherwise.
- When the game pauses, `WaveManager.pause` stops the same timer.

## 2. Saved data (SharedObject)

The game uses two local SharedObjects, with names that differ only in case:

| name | written by | field | meaning |
|---|---|---|---|
| `"RoboRampage"` | `PersistencyManager` | `playCount` | games started on this computer. Read for `Statistics`, increased by `ScrapAttackGameScreen` when a game completes. No explicit `flush()`, so Flash writes it when the player closes. |
| `"roboRampage"` | `GameWrapper.start` | `playerHighscore` | best score (height). `flush()` after every write. |

- Flash Player 30 on Windows keeps both names in **one** file, `RoboRampage.sol`. After one game (third projector
  run, `docs/reference-run.md`) it held both fields: `playCount` 1 and `playerHighscore` 0. Ruffle was not checked.
  After the owner's game (fourth run): `playCount` 2, `playerHighscore` 373.92. The height is stored as a
  fractional AMF number, while the HUD shows it rounded (374 FT).
  The port will use two distinct `localStorage` keys either way, since the fields do not overlap.
- `GameWrapper.setPlayerScore`: when the score passes the stored `playerHighscore` (the stored value must exist, and
  the previous score must not be 0), the game plays `VOICE_NEW_HEIGHT_RECORD`, shows "NEW HEIGHT RECORD!" once, and
  writes and flushes the new value.
- `GameWrapper.showGameOverSequence` passes "is this a new record" to `GameOverSequence`.
- Quirk: `GameWrapper.finishGame` writes `playerHighscore = playerScore` even when the score is lower than the stored
  record. The record therefore holds the last game's score, while "NEW HEIGHT RECORD!" compares against it. The
  owner decided to fix this in the port: `docs/deviations.md` DV1. In the port's code since 5 December 2026: the record
  is written only when nothing is saved yet or the new height is higher.
- Online high scores go through the portal (`ScreenContainer.saveHighscore`, `services.saveHighscore` and
  `showHighscores`). The port keeps them in the browser instead (`docs/deviations.md` DV6): local storage key
  `roborampage:highscores`, a JSON array of `{ score, name, date }` (height in feet as the game passes it, an
  optional name, an ISO 8601 date), best first, at most 100; `roborampage:highscore-name` holds the last name
  typed. Both are apart from the `roboRampage` shared object.
- The page's settings (`docs/deviations.md` DV8) are under `roborampage:settings`: `{ hideMiniclip, cheats }`, two
  booleans. A game started with `cheats` on, or on the test level, writes no high score and no
  `playerHighscore`.

## 3. Awards (`AwardsManager`)

- There are 12 awards. Their IDs (527–538) are the portal's award IDs.
- `AwardsManager.giveAward` sends each award once per game to `MiniclipGameManager.services.giveAward`. A repeat
  sends `AWARD_NOT_GIVEN` instead.
- The portal's answer sends `GameEvent.AWARD_GIVEN` or `AWARD_NOT_GIVEN` on the `World`. `GameWrapper` plays the
  matching voice and shows the message.
- Without the portal (offline), the game's own stand-in answers SUCCESS without the award, which `AwardsManager`
  ignores, so no award is ever announced. The port keeps awards in the browser instead (`docs/deviations.md`
  DV11): local storage key `roborampage:awards`, a JSON object `{ "<id>": "<date earned, ISO 8601>" }`. A new award
  is answered SUCCESS with `{ id }` (the "new award" voice), one earned before FAIL (the "not given" voice). A game
  that saves no score (cheats, test level) earns none and gets the offline answer.

| ID | constant | given by | condition |
|---|---|---|---|
| 527 | AWARD_BAZOOKA_ON_MAX | `Bazooka` | bazooka upgraded to its top level |
| 528 | AWARD_BIG_WRECKAGE | `GameWrapper.reviewAwardsOnEnemyKilled` | a boss is destroyed |
| 529 | AWARD_BULLET_DODGER | `RoboMe.step` | 120,000 ms (`getTimer`) without being hit, while alive |
| 530 | AWARD_CLOSE_CALL | `RoboMe.restoreHealth` | health was 1,000 or less when health is restored (health pack) |
| 531 | AWARD_FLAMETHROWER_ON_MAX | `Flamethrower` | flamethrower at its top level |
| 532 | AWARD_HUGE_KILL | `GameWrapper.reviewAwardsOnEnemyKilled` | the 4th kill with each gap under 1,500 ms |
| 533 | AWARD_MINIGUN_ON_MAX | `MachineGun` | minigun at level 4 or 5 |
| 534 | AWARD_ROBOCITY | `GameWrapper.handleTerrainChange` | score passes 2,000 ft |
| 535 | AWARD_SPACE | `GameWrapper.handleTerrainChange` | score passes 8,000 ft |
| 536 | AWARD_STRATOSPHERE | `GameWrapper.handleTerrainChange` | score passes 5,000 ft |
| 537 | AWARD_TAZER_ON_MAX | `Tazer` | tazer at its top level |
| 538 | AWARD_TRIPLE_KILL | `GameWrapper.reviewAwardsOnEnemyKilled` | the 3rd kill with each gap under 1,500 ms |

- The "on max" awards also have a "not given" voice (`VOICE_*_ON_MAX`), used when the award was already given.
- Kill timing:
  - `reviewAwardsOnEnemyKilled` measures the gap with `getTimer()` (wall-clock time, not game frames).
  - Quirk: the counter resets only when a gap is 1,500 ms or more. The timestamp is updated only on such a reset,
    so the 1,500 ms window is measured from the first kill of a chain, not from the previous kill.
- Killing a boss also changes the music by height: below 2,000 `GameTheme01`, below 5,000 `GameTheme02`,
  otherwise `GameTheme03`.

## 4. Score

- `GameWrapper.handleTerrainChange` sets the score each time the terrain changes:
  `score = (zeroGround - highestElevation) * GlobalSettings.realityDistortionRatio`.
  - The ratio is 32.8. This is the height of the scrap pile.
  - The score is kept unrounded. `HUD.updateScore` rounds it, never lowers the shown value, adds thousands commas
    and appends " ft".
- The height awards compare the rounded old and new score against `TerrainActor.ELEVATION_ROBOCITY` 2000,
  `ELEVATION_STRATOSPHERE` 5000 and `ELEVATION_SPACE` 8000.
- `handleTerrainChange` also bulldozes the terrain at both cage edges and adjusts the cage.

## 5. Analytics (`Statistics`, `Main.trackData`)

- `ScrapAttackGameScreen` sends `trackData("GameStart")` at the start. At the end it sends
  `trackData("GameData", Statistics.serialize())` with these fields:
  - sessionCount, playerScore, waveCount, sessionLength (s);
  - weaponUse0..3: seconds each weapon was held, sampled by a 1 s `Timer`, counted only once all four weapons
    are owned;
  - deadRoboMeX/Y, endHeight, terrainData (comma list);
  - weaponLevel0..3, enemyCount, bossLevel, bossType.
- These go to the portal only. The port drops them (category `drop` in the port map).

## 6. `GlobalSettings`

These are static constants in `com.miniclip.scrapattack.GlobalSettings`. Units are Box2D units (metres) and
seconds, at 30 pixels per metre (`RendererCamera(600, 600, 30, 1)` in `GameWrapper.initComposition`).

| group | values |
|---|---|
| world | gravity 8, realityDistortionRatio 32.8 |
| jetpack | jetpackFuelMax 80, jetpackFuelConsumption 1, jetpackFuelRegeneration 0, jetpackImpulse 30 |
| debris | debrisMinimumLifeSpan 10, debrisMinimumThreshold 0.1 |
| explosions | explosionDamage 5, explosionPushForce 25 |
| flying robots | flyingRobotStabilizationTorque 100, flyingRobotInertiaX 10, flyingRobotInertiaY 3, flyingRobotMaxSpeed 2 |
| RoboMe | roboMeDefaultHealth 5000, roboMeAirwalkRatio 20, roboMeWalkSpeed 0.3, roboMeJumpSpeed 6 |
| InsaneSaw | insaneSawDefaultHealth 50, insaneSawDamage 1, insaneSawFollowingThreshold 8, insaneSawChargingThreshold 3 |
| Blimp | blimpDefaultHealth 100, blimpWeaponReloadtime 8, blimpWeaponAmmoSpeed 6 |
| CrazyGun | crazyGunDefaultHealth 100, crazyGunReloadtime 9, crazyGunAmmoSpeed 6 |
| enemy weapons | enemyWeaponDamage 100 |
| Boss | bossDefaultHealth 1500, bossBazookaReloadTime 60, bossBazookaRocketSpeed 5, bossBazookaRocketDamage 400, bossFlamethrowerBulletDamage 200, bossSawDamageDamage 10 |
| others | droneDefaultHealth 50, junkDefaultHealth 25 |

The world settings that are not in `GlobalSettings`, from `GameWrapper.createWorld` and `WorldStepDetails`:

- `b2World` gravity (0, 8), sleeping allowed;
- velocity iterations 2, position iterations 2;
- step `dt` = 1/30 s every frame (the `WorldStepDetails` default, 0.0333…; `GameWrapper.createWorld` changes only
  the iteration counts);
- the SWF runs at 60 fps (`Main`, `[SWF]` metadata).
- So each real second advances the physics by 2 s, as long as Flash holds 60 fps. If the frame rate drops, the game
  slows down rather than taking bigger steps. The port must step once per 60 Hz tick with `dt` 1/30 to match.
  Check the speed in the reference run.
