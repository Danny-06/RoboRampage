# Deviations: where the port intentionally differs from the original

PLAN.md 4.2 and rule 10: the port keeps the original's behaviour, and every intended difference is listed here,
with the reason and who decided it.

## DV1. The saved high score only goes up

- **Decided:** 3 December 2026, by the owner ("Fix the score").
- **Original:** `GameWrapper.finishGame` writes `playerHighscore = playerScore` to the `roboRampage` shared object
  at the end of every game, also when the score is lower than the saved one. The saved value is therefore the
  last game's height, not the best one. On the next game, "NEW HEIGHT RECORD!" (`GameWrapper.setPlayerScore`)
  and the game-over screen's record flag (`GameWrapper.showGameOverSequence`) compare against it, so the record
  message can appear for a height below the real best. Details: `docs/data-formats.md`, saved data.
- **Port:** `finishGame` writes `playerHighscore` only when nothing is saved yet or the score is higher than the
  saved value. Nothing else changes:
  - the record checks during play;
  - the voice line and message;
  - the game-over flag;
  - the first game's save.
- **Where:** `GameWrapper.finishGame`, one condition. Mark the line in the ported file with a comment that names
  DV1.
- **Parity tests:** a test that compares with the original's saved data (PLAN.md 4.8) must expect this
  difference after a game that scores below the record.

## DV2. Time is the game clock, not the wall clock

- **Decided:** in the plan (PLAN.md 4.3, trap 12), confirmed with the plan.
- **Original:** `getTimer`, `Timer`, `setTimeout` and `Date` follow the wall clock. Frames come at up to 60 per
  second; when the computer is slow, frames come later and timers keep wall time.
- **Port:** the runtime counts fixed ticks of 1/60 s (`game/src/runtime/clock.ts`). `getTimer`, `Timer`,
  `setTimeout` and `dateNow` (written for the game's `new Date().getTime()`) read that count. A hidden tab or a
  slow frame delays the game as a whole instead of letting timers run ahead of the frames: the loop runs at most
  4 ticks per animation frame and drops the rest (`game/src/runtime/player.ts`).
- **Where:** `game/src/flash/utils/`, `game/src/runtime/clock.ts`, `game/src/runtime/player.ts`.

## DV3. A clip off the display list does not play

- **Decided:** proposed 3 December 2026 in Phase 4, confirmed by the owner the same day.
- **Original:** a `MovieClip` keeps playing its timeline while it is not on the display list, until the garbage
  collector takes it.
- **Port:** a clip plays while it is on the stage's display list. JavaScript cannot tell when an object would have
  been collected, so the only alternatives are "never stops" or "stops when removed".
- **Effect:** none found so far. A ported class that keeps a clip off the list and relies on it advancing has to
  move it itself (`nextFrame`, `gotoAndStop`); the port map review watches for it.

## DV4. No page scripts and no helper SWF for the mouse wheel

- **Decided:** proposed 3 December 2026 in Phase 5, waiting for the owner.
- **Original:** the game asks the hosting web page for mouse-wheel events through `ExternalInterface`
  (`MacMouseWheelHandler`, `MouseScrollDispatcher`: page scripts injected by the SWF) and listens for global mouse
  events from a helper SWF over `LocalConnection` (`ru.etcs` `GlobalMouse`). In the standalone projector neither
  is there: `ExternalInterface.available` is false and the helper SWF is not shipped, so the game uses Flash's own
  `MouseEvent.MOUSE_WHEEL` alone.
- **Port:** `ExternalInterface.available` is false, so the game takes the standalone branch, as in the
  projector. The page scripts and the helper SWF are not carried over. The browser's wheel events reach the stage
  as `MOUSE_WHEEL` with a delta of 3 per notch, with the sign of the browser's delta (`game/src/runtime/input.ts`).
- **Effect:** none expected: the browser page does not scroll under the game (trap 18), so the page scripts have
  nothing left to do. A wheel with fine steps (touchpads) gives a whole notch per event.

## DV5. A volume slider on the page

- **Decided:** asked for by the owner, 5 December 2026, in Phase 5 ("the volume is too high").
- **Original:** the game has only its own sound on/off button. The projector and the browser plugin leave the
  level to the system.
- **Port:** a slider at the top right of the page, outside the game's stage, sets a gain after everything the
  game plays (`game/src/runtime/volume.ts`, `setPageGain` in `game/src/runtime/audio/audio.ts`). The level is
  squared (the middle of the slider is a quarter of the gain), starts at 50 % and is kept in the browser's local
  storage under `roborampage:volume`, apart from the game's saved data. The game's own sound button is unchanged.
  The slider keeps its arrow keys from the game.
- **Effect:** the game sounds as in the original at 100 %. In a window exactly as wide as it is tall, the slider
  sits over the top right of the stage, where the weapon bar is.

## DV6. A local high-score box instead of the portal's

- **Decided:** asked for by the owner, 5 December 2026 ("implement GameServices.showHighscores"): save scores
  too, and always let the player add an optional name, with the date.
- **Original:** the game calls the Miniclip portal (`services.showHighscores`, `services.saveHighscore`). The portal
  loads its own online box from the web over the game's `Highscores` screen, which shows the "PREPARING" graphic,
  and dispatches `HighscoreEvent.CLOSE` when the box closes; the game then goes back to the main menu. The box is
  not part of the game, and offline it never appears (the projector stays on "PREPARING",
  `docs/reference-run.md`). Scores were tied to the player's portal login.
- **Port:** `GameServices` (`game/src/services/MiniclipGameManager.ts`) shows a box of its own over the stage
  (`game/src/services/highscoreBox.ts`), page HTML in the HUD's font, scaled with the canvas. After a game it shows
  the height reached and a name field (optional; the last name typed is already in it); Save or Enter adds the
  score and shows the table. HIGH SCORES on the menu shows the table: the top ten with name, height and date, the
  new score highlighted, and shown under the ten when it is lower. Close dispatches `HighscoreEvent.CLOSE` on the
  next tick, as the game expects. The scores stay in the browser's local storage (`game/src/services/highscores.ts`,
  `docs/data-formats.md`); nothing leaves the page. The level argument is ignored: there is one table. Keys typed
  in the box stay out of the game.
- **Effect:** after game over and from the menu, the game goes on as with the portal's box. The look of the box is
  new: there is no reference for it.
